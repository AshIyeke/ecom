import "server-only";

import { render } from "@react-email/components";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { renderTemplate, type OutboxRow } from "./templates";

const MAX_ATTEMPTS = 5;
let client: Resend | null = null;
function resend() {
  if (!process.env.RESEND_API_KEY) return null;
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/**
 * Testing switch: with EMAIL_REDIRECT_TO set, every email goes to that inbox and
 * the subject says who it was for. Needed while sending from onboarding@resend.dev,
 * which only delivers to the Resend account owner. Never set it in production.
 */
function route(to: string, subject: string) {
  const redirect = process.env.EMAIL_REDIRECT_TO?.trim();
  if (redirect && process.env.VERCEL_ENV !== "production") return { to: redirect, subject: `[to ${to}] ${subject}` };
  return { to, subject };
}

type Result = { id: string; template: string; status: "sent" | "skipped" | "retry" | "failed"; detail?: string };

async function sendOne(row: OutboxRow & { attempts: number }): Promise<Result> {
  const done = (status: "sent" | "skipped" | "failed", patch: Record<string, unknown> = {}) =>
    supabaseAdmin.from("notification_outbox").update({ status, ...patch }).eq("id", row.id).eq("status", "queued");

  // WhatsApp and SMS: no provider chosen yet. Logged so the timeline shows what would have gone.
  if (row.channel !== "email") {
    console.info(`[outbox] ${row.channel} ${row.template} → ${row.to_address} (log only, no provider yet)`);
    await done("skipped", { last_error: "No WhatsApp/SMS provider yet (log only)" });
    return { id: row.id, template: row.template, status: "skipped", detail: "no provider" };
  }

  const r = resend();
  if (!r) {
    // Without a key (local dev) leave it queued; nothing is lost.
    return { id: row.id, template: row.template, status: "retry", detail: "RESEND_API_KEY not set" };
  }

  let rendered;
  try {
    rendered = await renderTemplate(row);
  } catch (e) {
    return retry(row, `render: ${(e as Error).message}`);
  }
  if ("skip" in rendered) {
    await done("skipped", { last_error: rendered.skip });
    return { id: row.id, template: row.template, status: "skipped", detail: rendered.skip };
  }

  const { to, subject } = route(row.to_address, rendered.subject);
  if (!process.env.EMAIL_REDIRECT_TO && /@example\.(com|org|net)$/i.test(to)) {
    await done("skipped", { last_error: "Sample address" });
    return { id: row.id, template: row.template, status: "skipped", detail: "sample address" };
  }

  const html = await render(rendered.element);
  const { data, error } = await r.emails.send(
    {
      from: process.env.EMAIL_FROM ?? "Oud & Origin <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
      text: rendered.text,
      tags: [{ name: "template", value: row.template }],
    },
    // Same outbox row → same key: Resend sends it once even if two workers race.
    { idempotencyKey: `outbox-${row.id}` },
  );
  if (error) return retry(row, `${error.name}: ${error.message}`);

  await done("sent", { sent_at: new Date().toISOString(), provider_id: data?.id ?? null, last_error: null });
  return { id: row.id, template: row.template, status: "sent" };
}

async function retry(row: OutboxRow & { attempts: number }, message: string): Promise<Result> {
  const attempts = row.attempts + 1;
  const failed = attempts >= MAX_ATTEMPTS;
  const backoffMin = [1, 5, 15, 60, 240][Math.min(attempts - 1, 4)];
  await supabaseAdmin
    .from("notification_outbox")
    .update({
      attempts,
      last_error: message.slice(0, 500),
      status: failed ? "failed" : "queued",
      send_after: new Date(Date.now() + backoffMin * 60_000).toISOString(),
    })
    .eq("id", row.id);
  console.error(`[outbox] ${row.template} ${row.id} attempt ${attempts}: ${message}`);
  return { id: row.id, template: row.template, status: failed ? "failed" : "retry", detail: message };
}

/**
 * Sends what is due. Called right after an event (for that order) and by the
 * scheduled sweep. Safe to run twice at once: rows only move from queued, and
 * Resend dedupes on the idempotency key.
 */
export async function processOutbox(opts: { orderId?: string; limit?: number } = {}): Promise<Result[]> {
  let q = supabaseAdmin
    .from("notification_outbox")
    .select("id, template, channel, to_address, user_id, order_id, payload, attempts")
    .eq("status", "queued")
    // 30 s of slack: send_after is stamped by the database clock, which can run ahead of ours.
    .lte("send_after", new Date(Date.now() + 30_000).toISOString())
    .order("created_at")
    .limit(opts.limit ?? 25);
  if (opts.orderId) q = q.eq("order_id", opts.orderId);
  const { data, error } = await q;
  if (error) throw new Error(`outbox read: ${error.message}`);
  const results: Result[] = [];
  for (const row of data ?? []) {
    results.push(await sendOne({ ...row, payload: (row.payload ?? {}) as Record<string, unknown> } as OutboxRow & { attempts: number }));
  }
  return results;
}

/** Queue a message from app code (same rules as SQL's enqueue_notification). */
export async function enqueue(args: {
  template: string;
  payload: Record<string, unknown>;
  email?: string | null;
  phone?: string | null;
  userId?: string | null;
  orderId?: string | null;
  dedupe?: string;
  sendAfter?: Date;
}) {
  const { error } = await supabaseAdmin.rpc("enqueue_notification", {
    p_template: args.template,
    p_payload: args.payload as never,
    p_email: args.email ?? undefined,
    p_phone: args.phone ?? undefined,
    p_user_id: args.userId ?? undefined,
    p_order_id: args.orderId ?? undefined,
    p_dedupe: args.dedupe ?? undefined,
    p_send_after: (args.sendAfter ?? new Date()).toISOString(),
  });
  if (error) console.error(`[outbox] enqueue ${args.template}: ${error.message}`);
}
