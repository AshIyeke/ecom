"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalisePhone } from "@/lib/domain/checkout";

export type ToggleResult = { ok: true; saved: boolean } | { ok: false; signIn: string } | { ok: false; message: string };

/** Heart on cards and product pages. Signed-out shoppers are sent to sign in, then back. */
export async function toggleWishlist(productId: string, returnTo: string): Promise<ToggleResult> {
  if (!z.string().uuid().safeParse(productId).success) return { ok: false, message: "That product isn't available." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const back = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
  if (!auth.user) return { ok: false, signIn: `/account/sign-in?next=${encodeURIComponent(back)}` };

  const { data: existing } = await supabase.from("wishlist_items").select("product_id").eq("user_id", auth.user.id).eq("product_id", productId).maybeSingle();
  if (existing) {
    await supabase.from("wishlist_items").delete().eq("user_id", auth.user.id).eq("product_id", productId);
    revalidatePath("/account/wishlist");
    return { ok: true, saved: false };
  }
  const { data: p } = await supabase.from("products").select("from_price_ngn").eq("id", productId).eq("status", "published").maybeSingle();
  if (!p) return { ok: false, message: "That product isn't available." };
  const { error } = await supabase.from("wishlist_items").insert({ user_id: auth.user.id, product_id: productId, price_when_saved_ngn: p.from_price_ngn });
  if (error) return { ok: false, message: "We couldn't save that. Try again." };
  revalidatePath("/account/wishlist");
  return { ok: true, saved: true };
}

// ---------------------------------------------------------------------------
// Stock alerts ("Tell me when it's back")
// ---------------------------------------------------------------------------

export type AlertState = { status: "idle" | "ok" | "error"; message?: string; fieldErrors?: Record<string, string> };

const alertSchema = z
  .object({
    variantId: z.string().uuid(),
    email: z.string().trim().toLowerCase().email("Enter a full email address, like name@example.com."),
    whatsapp: z.literal("on").optional(),
    phone: z.string().trim().optional(),
  })
  .transform((d, ctx) => {
    let phone: string | null = null;
    if (d.whatsapp) {
      phone = d.phone ? normalisePhone(d.phone) : null;
      if (!phone) {
        ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a Nigerian mobile number, eg 0803 123 4567." });
        return z.NEVER;
      }
    }
    return { ...d, phone };
  });

export async function setStockAlert(_: AlertState, form: FormData): Promise<AlertState> {
  const parsed = alertSchema.safeParse({
    variantId: form.get("variantId"),
    email: form.get("email"),
    whatsapp: form.get("whatsapp") ?? undefined,
    phone: form.get("phone") ?? undefined,
  });
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0] ?? "form")] ??= i.message;
    return { status: "error", fieldErrors: fe, message: fe.variantId ? "Choose a size first." : undefined };
  }
  const d = parsed.data;
  const { data: v } = await supabaseAdmin.from("variants").select("id, product_id, products ( status )").eq("id", d.variantId).maybeSingle();
  if (!v || v.products?.status !== "published") return { status: "error", message: "That bottle isn't on the shelf any more." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id ?? null;

  // One pending alert per person and bottle: asking twice is fine and changes nothing.
  const { data: existing } = await supabaseAdmin
    .from("stock_alerts")
    .select("id")
    .eq("variant_id", d.variantId)
    .eq("kind", "back_in_stock")
    .eq("status", "pending")
    .eq("email", d.email)
    .maybeSingle();
  if (!existing) {
    const base = { product_id: v.product_id, variant_id: v.id, user_id: userId, email: d.email };
    const rows: { product_id: string; variant_id: string; user_id: string | null; email: string; channel: "email" | "whatsapp"; phone?: string }[] = [
      { ...base, channel: "email" },
    ];
    if (d.phone) rows.push({ ...base, channel: "whatsapp", phone: d.phone });
    const { error } = await supabaseAdmin.from("stock_alerts").insert(rows);
    if (error) return { status: "error", message: "That didn't go through. Try again in a moment." };
  }
  if (userId) revalidatePath("/account/alerts");
  return { status: "ok", message: d.email };
}
