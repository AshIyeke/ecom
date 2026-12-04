"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/auth/guards";
import { NIGERIAN_STATES, normalisePhone } from "@/lib/domain/checkout";
import { addToBag } from "@/lib/actions/bag";

export type FormState = { status: "idle" | "ok" | "error"; message?: string; fieldErrors?: Record<string, string> };

function fieldErrors(issues: z.core.$ZodIssue[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));

const phoneField = z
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
  });

// ---------------------------------------------------------------------------
// Your details and consent
// ---------------------------------------------------------------------------

const detailsSchema = z.object({
  first_name: z.string().trim().min(1, "Enter your first name.").max(60),
  last_name: optionalText(60),
  phone: phoneField,
  birthday: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v) < new Date()), "Enter a date in the past."),
});

export async function updateDetails(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = detailsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const d = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({ first_name: d.first_name, last_name: d.last_name, phone: d.phone, birthday: d.birthday, name: [d.first_name, d.last_name].filter(Boolean).join(" ") })
    .eq("id", user.id);
  if (error) return { status: "error", message: "We couldn't save that. Try again." };
  revalidatePath("/account", "layout");
  return { status: "ok", message: "Saved." };
}

const CHANNELS = ["email", "sms", "whatsapp"] as const;

/** Marketing and order-update preferences. Every change is written to consent_log. */
export async function updateConsent(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: current } = await supabase.from("profiles").select("marketing_consent, order_updates, phone").eq("id", user.id).single();
  const marketing = Object.fromEntries(CHANNELS.map((c) => [c, form.get(`marketing_${c}`) === "on"])) as Record<(typeof CHANNELS)[number], boolean>;
  const updates = { email: true, sms: form.get("updates_sms") === "on", whatsapp: form.get("updates_whatsapp") === "on" };

  if ((marketing.sms || marketing.whatsapp || updates.sms || updates.whatsapp) && !current?.phone) {
    return { status: "error", message: "Add a phone number in your details first." };
  }

  const before = { m: (current?.marketing_consent ?? {}) as Record<string, boolean>, u: (current?.order_updates ?? {}) as Record<string, boolean> };
  const { error } = await supabase.from("profiles").update({ marketing_consent: marketing, order_updates: updates }).eq("id", user.id);
  if (error) return { status: "error", message: "We couldn't save that. Try again." };

  const log = [
    ...CHANNELS.filter((c) => !!before.m[c] !== marketing[c]).map((c) => ({ channel: c, purpose: "marketing", granted: marketing[c] })),
    ...(["sms", "whatsapp"] as const).filter((c) => !!before.u[c] !== updates[c]).map((c) => ({ channel: c, purpose: "order_updates", granted: updates[c] })),
  ].map((r) => ({ ...r, user_id: user.id, email: user.email ?? null, phone: current?.phone ?? null, source: "account" }));
  if (log.length) await supabaseAdmin.from("consent_log").insert(log);

  revalidatePath("/account/details");
  return { status: "ok", message: "Preferences saved." };
}

/**
 * Deletes the sign-in and personal details. Orders stay (tax records) but are
 * detached from the account; addresses, wishlist and alerts go with the user.
 */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (form.get("confirm") !== "on") return { status: "error", message: "Tick the box to confirm." };
  if (user.app_metadata?.role && user.app_metadata.role !== "user") {
    return { status: "error", message: "Staff accounts are removed by the owner in admin." };
  }
  await supabaseAdmin
    .from("consent_log")
    .insert({ user_id: null, email: user.email ?? null, purpose: "marketing", granted: false, source: "account_deleted" });
  await supabaseAdmin.from("newsletter_subscribers").update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() }).eq("user_id", user.id);
  await supabaseAdmin.from("profiles").delete().eq("id", user.id);
  const { error } = await supabaseAdmin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("deleteUser", error.message);
    return { status: "error", message: "We couldn't delete your account just now. Contact us and we'll do it." };
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/?account=deleted");
}

// ---------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------

const addressSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
    label: z.string().trim().min(1, "Give it a name, eg Home.").max(30),
    recipient_name: optionalText(80),
    phone: phoneField,
    street: z.string().trim().min(3, "Enter the house number and street.").max(160),
    area: optionalText(80),
    state: z.string().trim().min(1, "Choose a state."),
    country: z.string().trim().min(2).max(60).default("Nigeria"),
    landmark: optionalText(160),
    is_default: z.string().optional().transform((v) => v === "on"),
  })
  .refine((a) => a.country !== "Nigeria" || (NIGERIAN_STATES as readonly string[]).includes(a.state), { path: ["state"], message: "Choose a state." });

export async function saveAddress(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = addressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, ...a } = parsed.data;
  const supabase = await createClient();

  const { count } = await supabase.from("addresses").select("id", { count: "exact", head: true });
  const makeDefault = a.is_default || (count ?? 0) === 0;
  if (makeDefault) await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);

  const row = { ...a, is_default: makeDefault, user_id: user.id };
  const { error } = id
    ? await supabase.from("addresses").update(row).eq("id", id)
    : await supabase.from("addresses").insert(row);
  if (error) return { status: "error", message: "We couldn't save that address. Try again." };
  revalidatePath("/account/addresses");
  return { status: "ok", message: id ? "Address updated." : "Address added." };
}

export async function deleteAddress(id: string): Promise<void> {
  const user = await requireUser();
  if (!z.string().uuid().safeParse(id).success) return;
  const supabase = await createClient();
  const { data } = await supabase.from("addresses").delete().eq("id", id).select("is_default").maybeSingle();
  if (data?.is_default) {
    const { data: next } = await supabase.from("addresses").select("id").eq("user_id", user.id).order("created_at").limit(1).maybeSingle();
    if (next) await supabase.from("addresses").update({ is_default: true }).eq("id", next.id);
  }
  revalidatePath("/account/addresses");
}

export async function setDefaultAddress(id: string): Promise<void> {
  const user = await requireUser();
  if (!z.string().uuid().safeParse(id).success) return;
  const supabase = await createClient();
  await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
  await supabase.from("addresses").update({ is_default: true }).eq("id", id);
  revalidatePath("/account/addresses");
}

// ---------------------------------------------------------------------------
// Alerts, wishlist, buy again
// ---------------------------------------------------------------------------

export async function cancelAlert(id: string): Promise<void> {
  await requireUser();
  if (!z.string().uuid().safeParse(id).success) return;
  const supabase = await createClient();
  await supabase.from("stock_alerts").update({ status: "cancelled" }).eq("id", id);
  revalidatePath("/account/alerts");
  revalidatePath("/account/wishlist");
}

export async function removeFromWishlist(productId: string): Promise<void> {
  const user = await requireUser();
  if (!z.string().uuid().safeParse(productId).success) return;
  const supabase = await createClient();
  await supabase.from("wishlist_items").delete().eq("user_id", user.id).eq("product_id", productId);
  revalidatePath("/account/wishlist");
}

/** Puts an earlier order's bottles back in the bag (what is still in stock). */
export async function buyAgain(orderNumber: string): Promise<{ added: number; skipped: number }> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("id").eq("number", orderNumber).eq("user_id", user.id).maybeSingle();
  if (!order) return { added: 0, skipped: 0 };
  const { data: lines } = await supabase
    .from("order_lines")
    .select("variant_id, qty, parent_line_id, is_free_sample, bundle_id")
    .eq("order_id", order.id);
  let added = 0;
  let skipped = 0;
  for (const l of lines ?? []) {
    if (!l.variant_id || l.parent_line_id || l.is_free_sample || l.bundle_id) continue;
    const r = await addToBag({ variantId: l.variant_id, qty: l.qty });
    if (r.ok) added += 1;
    else skipped += 1;
  }
  revalidatePath("/", "layout");
  return { added, skipped };
}
