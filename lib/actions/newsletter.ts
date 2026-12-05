"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { processOutbox } from "@/lib/notify/send";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { TOPIC_IDS } from "@/lib/newsletter-topics";

export type NewsletterState = { status: "idle" | "ok" | "error"; message?: string };

const schema = z.object({ email: z.string().trim().toLowerCase().email("Enter a full email address, like name@example.com.") });

/** Double opt-in: store as pending and queue the confirm email. Never reveals whether the address was already on the list. */
export async function subscribeNewsletter(_: NewsletterState, form: FormData): Promise<NewsletterState> {
  const parsed = schema.safeParse({ email: form.get("email") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const email = parsed.data.email;

  const { data: existing } = await supabaseAdmin.from("newsletter_subscribers").select("status, token").eq("email", email).maybeSingle();
  if (existing?.status === "subscribed") return { status: "ok" };

  let token = existing?.token;
  if (!existing) {
    const { data, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .insert({ email, source: "footer" })
      .select("token")
      .single();
    if (error) return { status: "error", message: "That didn't go through. Try again in a moment." };
    token = data.token;
  } else if (existing.status === "unsubscribed") {
    await supabaseAdmin.from("newsletter_subscribers").update({ status: "pending", unsubscribed_at: null }).eq("email", email);
  }

  await supabaseAdmin.rpc("enqueue_notification", {
    p_template: "newsletter_confirm",
    p_payload: { email, token },
    p_email: email,
    p_dedupe: `newsletter_confirm:${email}:${new Date().toISOString().slice(0, 10)}`,
  });
  after(() => processOutbox().catch((e) => console.error("outbox", e)));
  return { status: "ok" };
}

const tokenSchema = z.string().regex(/^[a-f0-9]{32}$/);

/** Shared by the confirm link and the account: subscriber row, profile consent, consent log. */
async function setSubscription(token: string, on: boolean, source: string): Promise<boolean> {
  if (!tokenSchema.safeParse(token).success) return false;
  const now = new Date().toISOString();
  const { data: sub } = await supabaseAdmin
    .from("newsletter_subscribers")
    .update(on ? { status: "subscribed", confirmed_at: now, unsubscribed_at: null } : { status: "unsubscribed", unsubscribed_at: now })
    .eq("token", token)
    .select("email, user_id")
    .maybeSingle();
  if (!sub) return false;
  const { data: prof } = await supabaseAdmin.from("profiles").select("id, marketing_consent").ilike("email", sub.email).maybeSingle();
  if (prof) {
    const mc = { ...((prof.marketing_consent as Record<string, boolean> | null) ?? {}), email: on };
    await supabaseAdmin.from("profiles").update({ marketing_consent: mc }).eq("id", prof.id);
  }
  await supabaseAdmin.from("consent_log").insert({ user_id: prof?.id ?? sub.user_id ?? null, email: sub.email, channel: "email", purpose: "marketing", granted: on, source });
  return true;
}

/** The confirm link: subscribe, then send the welcome letter once per address (Figma 603:6405). */
export async function confirmNewsletter(token: string): Promise<boolean> {
  const ok = await setSubscription(token, true, "newsletter_confirm");
  if (ok) {
    const { data: sub } = await supabaseAdmin.from("newsletter_subscribers").select("email").eq("token", token).maybeSingle();
    if (sub) {
      await supabaseAdmin.rpc("enqueue_notification", {
        p_template: "newsletter_welcome",
        p_payload: { email: sub.email, token },
        p_email: sub.email,
        p_dedupe: `newsletter_welcome:${sub.email}`,
      });
      after(() => processOutbox().catch((e) => console.error("outbox", e)));
    }
  }
  return ok;
}

export async function unsubscribeNewsletter(form: FormData): Promise<void> {
  const ok = await setSubscription(String(form.get("token") ?? ""), false, "newsletter_unsubscribe");
  redirect(ok ? `/newsletter/unsubscribed?t=${String(form.get("token"))}` : "/newsletter/unsubscribed?invalid=1");
}

export type TopicsState = { status: "idle" | "saved" | "error"; message?: string; at?: number };

/** "Save choices" on /newsletter/subscribed: the token from the confirm link identifies the subscriber. */
export async function saveNewsletterTopics(_: TopicsState, form: FormData): Promise<TopicsState> {
  const token = String(form.get("token") ?? "");
  if (!tokenSchema.safeParse(token).success) return { status: "error", message: "That link has expired. Open the newest email from us and try again." };
  const topics = form.getAll("topic").map(String).filter((t) => TOPIC_IDS.includes(t));
  if (topics.length === 0) return { status: "error", message: "Pick at least one, or unsubscribe from everything below." };
  const { data } = await supabaseAdmin
    .from("newsletter_subscribers")
    .update({ topics: topics.length === TOPIC_IDS.length ? [] : topics })
    .eq("token", token)
    .eq("status", "subscribed")
    .select("id")
    .maybeSingle();
  if (!data) return { status: "error", message: "We couldn't find that subscription. It may have been stopped." };
  return { status: "saved", at: Date.now() };
}

/** "Subscribe again" after unsubscribing: the address was confirmed before, so no second opt-in email. */
export async function resubscribeNewsletter(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const ok = await setSubscription(token, true, "newsletter_resubscribe");
  redirect(ok ? `/newsletter/subscribed?t=${token}` : "/newsletter/unsubscribed?invalid=1");
}
