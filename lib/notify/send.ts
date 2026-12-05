import "server-only";

import { render } from "@react-email/components";
import { Resend } from "resend";
import nodemailer, { type Transporter } from "nodemailer";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { renderTemplate, type OutboxRow } from "./templates";

const MAX_ATTEMPTS = 5;

type Message = { from: string; to: string; subject: string; html: string; text: string; template: string; outboxId: string };
type Mailer = (m: Message) => Promise<{ id: string | null; error: string | null }>;

/**
 * Who delivers the email. EMAIL_PROVIDER=smtp sends through an ordinary mailbox
 * (the shop's Gmail with an app password) until there is a domain; resend is the
 * launch setup. Unset: SMTP when SMTP_HOST is set, otherwise Resend.
 */
function provider(): "smtp" | "resend" {
  const p = process.env.EMAIL_PROVIDER?.trim().toLowerCase();
  if (p === "smtp" || p === "resend") return p;
  return process.env.SMTP_HOST ? "smtp" : "resend";
}

let resendClient: Resend | null = null;
let smtp: Transporter | null = null;

function mailer(): Mailer | null {
  if (provider() === "smtp") {
    const { SMTP_HOST, SMTP_USER } = process.env;
    // Gmail shows app passwords in groups of four; the spaces are not part of it.
    const SMTP_PASS = process.env.SMTP_PASS?.replace(/\s+/g, "");
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
    const port = Number(process.env.SMTP_PORT ?? 465);
    smtp ??= nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    const t = smtp;
    return async (m) => {
      try {
        const info = await t.sendMail({
          from: m.from,
          to: m.to,
          subject: m.subject,
          html: m.html,
          text: m.text,
          // Stable id per outbox row, so a retried row reads as the same message.
          messageId: `<outbox-${m.outboxId}@oud-and-origin>`,
          headers: { "X-Template": m.template },
        });
        return { id: info.messageId ?? null, error: null };
      } catch (e) {
        return { id: null, error: (e as Error).message };
      }
    };
  }
  if (!process.env.RESEND_API_KEY) return null;
  resendClient ??= new Resend(process.env.RESEND_API_KEY);
  const r = resendClient;
  return async (m) => {
    const { data, error } = await r.emails.send(
      { from: m.from, to: [m.to], subject: m.subject, html: m.html, text: m.text, tags: [{ name: "template", value: m.template }] },
      // Same outbox row → same key: Resend sends it once even if two workers race.
      { idempotencyKey: `outbox-${m.outboxId}` },
    );
    return { id: data?.id ?? null, error: error ? `${error.name}: ${error.message}` : null };
  };
}

function sender() {
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  if (provider() === "smtp") return `Oud & Origin <${process.env.SMTP_USER}>`;
  return "Oud & Origin <onboarding@resend.dev>";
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

  const send = mailer();
  if (!send) {
    // Not configured (local dev): leave it queued; nothing is lost.
    return { id: row.id, template: row.template, status: "retry", detail: "email sending not configured" };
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
  const { id, error } = await send({ from: sender(), to, subject, html, text: rendered.text, template: row.template, outboxId: row.id });
  if (error) return retry(row, error);

  await done("sent", { sent_at: new Date().toISOString(), provider_id: id, last_error: null });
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
 * scheduled sweep. Rows only move from queued; Resend also dedupes on the
 * idempotency key.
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
