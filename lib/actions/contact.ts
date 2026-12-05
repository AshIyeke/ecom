"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalisePhone } from "@/lib/domain/checkout";
import { enqueue, processOutbox } from "@/lib/notify/send";

export type ContactState =
  | { status: "idle" | "error"; message?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> }
  | { status: "sent"; first: string; email: string; topic: Topic; order: string | null; text: string; at: number };

const TOPICS = ["order", "return", "advice", "events", "other"] as const;
type Topic = (typeof TOPICS)[number];

const schema = z.object({
  name: z.string().trim().min(2, "Add your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a full email address, like name@example.com."),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const p = normalisePhone(v);
      if (!p) {
        ctx.addIssue({ code: "custom", message: "Enter a Nigerian mobile number, eg 0803 123 4567." });
        return z.NEVER;
      }
      return p;
    }),
  topic: z.enum(TOPICS, { message: "Choose what it's about." }),
  order: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .refine((v) => !v || /^OO-\d{4,7}$/.test(v), "Order numbers look like OO-10482."),
  message: z.string().trim().min(10, "Tell us a little more.").max(3000, "Keep it under 3,000 characters."),
});

export async function sendContactMessage(_: ContactState, form: FormData): Promise<ContactState> {
  // Bots fill every field; people never see this one.
  if (String(form.get("company") ?? "").trim()) redirect("/contact/sent");

  const get = (k: string) => String(form.get(k) ?? "");
  const parsed = schema.safeParse({ name: get("name"), email: get("email"), phone: get("phone"), topic: get("topic"), order: get("order"), message: get("message") });
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { status: "error", fieldErrors: fe, values: { name: get("name"), email: get("email"), topic: get("topic"), order: get("order"), message: get("message") } };
  }
  const d = parsed.data;

  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await supabaseAdmin.from("contact_messages").select("id", { count: "exact", head: true }).eq("email", d.email).gte("created_at", since);
  const values = { name: d.name, email: d.email, topic: d.topic, order: d.order ?? "", message: d.message };
  if ((count ?? 0) >= 3) return { status: "error", message: "We have your messages. Give us a little time to reply.", values };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: msg, error } = await supabaseAdmin
    .from("contact_messages")
    .insert({ name: d.name, email: d.email, phone: d.phone, topic: d.topic, order_number: d.order || null, message: d.message, user_id: auth.user?.id ?? null })
    .select("id")
    .single();
  if (error) {
    console.error("contact insert", error);
    return { status: "error", message: "That didn't send. Try again in a moment.", values };
  }

  await enqueue({ template: "contact_received", payload: { message: d.message }, email: d.email, userId: auth.user?.id, dedupe: `contact_received:${msg.id}` });
  await supabaseAdmin.rpc("notify_staff", {
    p_template: "staff_contact_message",
    p_payload: { message_id: msg.id, name: d.name, email: d.email, order_number: d.order || null, topic: d.topic, message: d.message },
    p_dedupe: `staff_contact_message:${msg.id}`,
  });
  after(() => processOutbox().catch((e) => console.error("outbox", e)));
  return { status: "sent", first: d.name.split(/\s+/)[0], email: d.email, topic: d.topic, order: d.order || null, text: d.message, at: Date.now() };
}

// ---------------------------------------------------------------------------
// "Ask us for a brand" (Figma Brands A to Z 268:1506): brand and perfume, and WhatsApp or email to reply on.

export type BrandRequestState =
  | { status: "idle" | "error"; message?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> }
  | { status: "sent"; wanted: string; via: "email" | "whatsapp"; at: number };

export async function requestBrand(_: BrandRequestState, form: FormData): Promise<BrandRequestState> {
  if (String(form.get("company") ?? "").trim()) return { status: "sent", wanted: "", via: "email", at: Date.now() };
  const wanted = String(form.get("wanted") ?? "").trim();
  const reach = String(form.get("reach") ?? "").trim();
  const values = { wanted, reach };
  const fe: Record<string, string> = {};
  if (wanted.length < 3) fe.wanted = "Tell us the brand and the perfume.";
  else if (wanted.length > 200) fe.wanted = "Keep it under 200 characters.";

  let email: string | null = null;
  let phone: string | null = null;
  if (reach.includes("@")) {
    const e = z.string().email().safeParse(reach.toLowerCase());
    if (e.success) email = e.data;
    else fe.reach = "Enter a full email address, like name@example.com.";
  } else if (reach) {
    phone = normalisePhone(reach);
    if (!phone) fe.reach = "Enter a WhatsApp number, eg 0803 123 4567, or an email address.";
  } else fe.reach = "Add a WhatsApp number or an email so we can reply.";
  if (Object.keys(fe).length) return { status: "error", fieldErrors: fe, values };

  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await supabaseAdmin
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq(email ? "email" : "phone", (email ?? phone)!)
    .gte("created_at", since);
  if ((count ?? 0) >= 3) return { status: "error", message: "We have your requests. Give us a little time to reply.", values };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const message = `Brand request: ${wanted}`;
  const { data: msg, error } = await supabaseAdmin
    .from("contact_messages")
    .insert({ name: "Brand request", email, phone, topic: "brand", message, user_id: auth.user?.id ?? null })
    .select("id")
    .single();
  if (error) {
    console.error("brand request insert", error);
    return { status: "error", message: "That didn't send. Try again in a moment.", values };
  }

  if (email) await enqueue({ template: "contact_received", payload: { message }, email, userId: auth.user?.id, dedupe: `contact_received:${msg.id}` });
  await supabaseAdmin.rpc("notify_staff", {
    p_template: "staff_contact_message",
    p_payload: { message_id: msg.id, name: "Brand request", email, phone, topic: "brand", message },
    p_dedupe: `staff_contact_message:${msg.id}`,
  });
  after(() => processOutbox().catch((e) => console.error("outbox", e)));
  return { status: "sent", wanted, via: email ? "email" : "whatsapp", at: Date.now() };
}
