"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LONGEVITY, PROJECTION, SEASONS } from "@/lib/domain/reviews";


export type ReviewEligibility =
  | { signedIn: false }
  | { signedIn: true; alreadyReviewed: boolean; verified: boolean; defaultName: string };

async function purchasedOrder(userId: string, productId: string): Promise<string | null> {
  const { data: p } = await supabaseAdmin.from("products").select("slug").eq("id", productId).maybeSingle();
  if (!p) return null;
  const { data } = await supabaseAdmin
    .from("order_lines")
    .select("order_id, orders!inner ( user_id, status )")
    .eq("product_slug", p.slug)
    .eq("is_free_sample", false)
    .eq("orders.user_id", userId)
    .in("orders.status", ["delivered", "return_requested", "returned", "refunded"])
    .limit(1);
  return data?.[0]?.order_id ?? null;
}

/** Asked when "Write a review" is opened, so signed-out shoppers sign in before typing. */
export async function reviewEligibility(productId: string): Promise<ReviewEligibility> {
  if (!z.string().uuid().safeParse(productId).success) return { signedIn: false };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { signedIn: false };
  const [{ data: existing }, orderId, { data: prof }] = await Promise.all([
    supabaseAdmin.from("reviews").select("id").eq("product_id", productId).eq("user_id", auth.user.id).maybeSingle(),
    purchasedOrder(auth.user.id, productId),
    supabase.from("profiles").select("first_name, last_name").eq("id", auth.user.id).maybeSingle(),
  ]);
  const name = [prof?.first_name, prof?.last_name ? `${prof.last_name[0]}.` : null].filter(Boolean).join(" ");
  return { signedIn: true, alreadyReviewed: !!existing, verified: !!orderId, defaultName: name };
}

export type ReviewState = { status: "idle" | "ok" | "error"; message?: string; fieldErrors?: Record<string, string> };

const schema = z.object({
  productId: z.string().uuid(),
  stars: z.coerce.number().int().min(1, "Choose a star rating.").max(5),
  longevity: z.enum(LONGEVITY).optional(),
  projection: z.enum(PROJECTION).optional(),
  season: z.enum(SEASONS).optional(),
  title: z.string().trim().max(80, "Keep the title under 80 characters.").optional(),
  body: z.string().trim().min(20, "Tell us a little more: at least 20 characters.").max(2000, "Keep it under 2,000 characters."),
  author: z.string().trim().min(2, "Add the name to show.").max(40),
});

const opt = (v: FormDataEntryValue | null) => (v ? String(v) : undefined);

/** Reviews wait for a quick read before they appear (moderated in admin). */
export async function submitReview(_: ReviewState, form: FormData): Promise<ReviewState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "error", message: "Sign in to leave a review." };

  const parsed = schema.safeParse({
    productId: form.get("productId"),
    stars: form.get("stars") ?? 0,
    longevity: opt(form.get("longevity")),
    projection: opt(form.get("projection")),
    season: opt(form.get("season")),
    title: opt(form.get("title")),
    body: form.get("body") ?? "",
    author: form.get("author") ?? "",
  });
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { status: "error", fieldErrors: fe };
  }
  const d = parsed.data;
  const { data: product } = await supabaseAdmin.from("products").select("id").eq("id", d.productId).eq("status", "published").maybeSingle();
  if (!product) return { status: "error", message: "That product isn't available." };

  const orderId = await purchasedOrder(auth.user.id, d.productId);
  const { error } = await supabaseAdmin.from("reviews").insert({
    product_id: d.productId,
    user_id: auth.user.id,
    order_id: orderId,
    verified: !!orderId,
    author_name: d.author,
    stars: d.stars,
    longevity: d.longevity ?? null,
    projection: d.projection ?? null,
    season: d.season ?? null,
    title: d.title || null,
    body: d.body,
    status: "pending",
  });
  if (error) {
    if (error.code === "23505") return { status: "error", message: "You've already reviewed this one. Thank you." };
    console.error("review insert", error);
    return { status: "error", message: "That didn't go through. Try again in a moment." };
  }
  return { status: "ok" };
}
