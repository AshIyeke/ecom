"use server";

import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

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
  return { status: "ok" };
}
