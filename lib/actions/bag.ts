"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findOpenCartId, GUEST_COOKIE } from "@/lib/data/bag";

export type BagResult = { ok: true; count: number } | { ok: false; message: string };

const GUEST_MAX_AGE = 60 * 60 * 24 * 60; // 60 days

/** The visitor's open cart, created on first use. */
async function ensureCart(): Promise<string> {
  const existing = await findOpenCartId();
  if (existing) return existing;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) {
    const { data, error } = await supabaseAdmin
      .from("carts")
      .insert({ user_id: auth.user.id, email: auth.user.email ?? null })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id;
  }

  const token = randomBytes(24).toString("base64url");
  const { data, error } = await supabaseAdmin.from("carts").insert({ guest_token: token }).select("id").single();
  if (error) throw new Error(error.message);
  (await cookies()).set(GUEST_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_MAX_AGE,
  });
  return data.id;
}

async function countLines(cartId: string) {
  const { data } = await supabaseAdmin.from("cart_lines").select("qty").eq("cart_id", cartId);
  return (data ?? []).reduce((n, l) => n + l.qty, 0);
}

async function available(variantId: string): Promise<number> {
  const { data } = await supabaseAdmin.from("variant_availability").select("available").eq("variant_id", variantId).maybeSingle();
  return data?.available ?? 0;
}

const addSchema = z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(20).default(1) });

export async function addToBag(input: { variantId: string; qty?: number }): Promise<BagResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose a size first." };
  const { variantId, qty } = parsed.data;

  const { data: variant } = await supabaseAdmin
    .from("variants")
    .select("id, status, products!inner ( status )")
    .eq("id", variantId)
    .maybeSingle();
  if (!variant || variant.status !== "published" || variant.products.status !== "published") {
    return { ok: false, message: "This size is no longer on sale." };
  }

  try {
    const cartId = await ensureCart();
    const { data: line } = await supabaseAdmin
      .from("cart_lines")
      .select("id, qty")
      .eq("cart_id", cartId)
      .eq("variant_id", variantId)
      .maybeSingle();
    const want = (line?.qty ?? 0) + qty;
    const left = await available(variantId);
    if (left <= 0) return { ok: false, message: "Sold out. Ask us to tell you when it is back." };
    if (want > left) return { ok: false, message: `Only ${left} left. ${line ? "You already have them in your bag." : ""}`.trim() };

    if (line) await supabaseAdmin.from("cart_lines").update({ qty: want }).eq("id", line.id);
    else await supabaseAdmin.from("cart_lines").insert({ cart_id: cartId, variant_id: variantId, qty });

    revalidatePath("/", "layout");
    return { ok: true, count: await countLines(cartId) };
  } catch (e) {
    console.error("addToBag", e);
    return { ok: false, message: "That didn't go through. Try again." };
  }
}

const bundleSchema = z.object({ slug: z.string().min(1).max(80), variantIds: z.array(z.string().uuid()).max(10).default([]) });

/**
 * Layering sets, discovery sets and pick-your-own as one bag line. Choices are
 * checked here; the price always comes from quote_cart.
 * - layering: no choice (default pair) or [mist, perfume] where the mist may be the alternate.
 * - discovery_pick: exactly `vials` sample variants.
 */
export async function addBundleToBag(input: { slug: string; variantIds?: string[] }): Promise<BagResult> {
  const parsed = bundleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That set isn't available." };
  const { slug, variantIds } = parsed.data;

  const { data: b } = await supabaseAdmin
    .from("bundles")
    .select("id, kind, vials, status, bundle_items ( variant_id, role )")
    .eq("slug", slug)
    .maybeSingle();
  if (!b || b.status !== "published") return { ok: false, message: "That set isn't available." };

  let chosen: string[] = [];
  if (b.kind === "layering" && variantIds.length) {
    const allowed = new Set(b.bundle_items.map((i) => i.variant_id));
    if (variantIds.length !== 2 || variantIds.some((v) => !allowed.has(v))) return { ok: false, message: "Choose one mist and the perfume." };
    chosen = variantIds;
  } else if (b.kind === "layering_pick") {
    // Make your own pair: one full-size body mist and one of our own full-size perfumes.
    const unique = [...new Set(variantIds)];
    const { data: vs } = unique.length === 2
      ? await supabaseAdmin.from("variants").select("id, is_sample, status, products ( type, shelf, status )").in("id", unique)
      : { data: [] };
    const ok = (vs ?? []).filter((v) => !v.is_sample && v.status === "published" && v.products?.status === "published");
    const mists = ok.filter((v) => v.products?.type === "body_mist").length;
    const perfumes = ok.filter((v) => v.products?.type === "perfume" && v.products?.shelf === "own").length;
    if (mists !== 1 || perfumes !== 1) return { ok: false, message: "Choose one body mist and one of our perfumes." };
    chosen = unique;
  } else if (b.kind === "discovery_pick") {
    const need = b.vials ?? 5;
    const unique = [...new Set(variantIds)];
    if (unique.length !== need) return { ok: false, message: `Choose ${need} different perfumes.` };
    const { data: vs } = await supabaseAdmin.from("variants").select("id, is_sample, status").in("id", unique);
    if ((vs ?? []).length !== need || vs!.some((v) => !v.is_sample || v.status !== "published")) return { ok: false, message: "One of those samples isn't available." };
    chosen = unique;
  }

  const items = chosen.length ? chosen : b.bundle_items.filter((i) => i.role !== "alternate_mist").map((i) => i.variant_id);
  for (const id of items) {
    if ((await available(id)) <= 0) {
      return { ok: false, message: b.kind === "layering" ? "Part of this pair is sold out. Try the other mist." : "One of those is sold out right now." };
    }
  }

  try {
    const cartId = await ensureCart();
    const { data: lines } = await supabaseAdmin.from("cart_lines").select("id, qty, bundle_variant_ids").eq("cart_id", cartId).eq("bundle_id", b.id);
    const same = (lines ?? []).find((l) => [...l.bundle_variant_ids].sort().join() === [...chosen].sort().join());
    if (same) await supabaseAdmin.from("cart_lines").update({ qty: Math.min(same.qty + 1, 20) }).eq("id", same.id);
    else await supabaseAdmin.from("cart_lines").insert({ cart_id: cartId, bundle_id: b.id, bundle_variant_ids: chosen, qty: 1 });
    revalidatePath("/", "layout");
    return { ok: true, count: await countLines(cartId) };
  } catch (e) {
    console.error("addBundleToBag", e);
    return { ok: false, message: "That didn't go through. Try again." };
  }
}

// ---------------------------------------------------------------------------
// Editing the bag. Every action re-finds the visitor's cart on the server and
// only touches lines in it.
// ---------------------------------------------------------------------------
async function ownLine(lineId: string) {
  const cartId = await findOpenCartId();
  if (!cartId) return null;
  const { data } = await supabaseAdmin
    .from("cart_lines")
    .select("id, cart_id, variant_id, bundle_id, qty")
    .eq("id", lineId)
    .eq("cart_id", cartId)
    .maybeSingle();
  return data;
}

function done() {
  revalidatePath("/", "layout");
}

export async function updateLineQty(lineId: string, qty: number): Promise<BagResult> {
  const parsed = z.object({ lineId: z.string().uuid(), qty: z.number().int().min(0).max(20) }).safeParse({ lineId, qty });
  if (!parsed.success) return { ok: false, message: "Choose a quantity between 1 and 20." };
  const line = await ownLine(lineId);
  if (!line) return { ok: false, message: "That item is no longer in your bag." };
  if (qty === 0) {
    await supabaseAdmin.from("cart_lines").delete().eq("id", line.id);
  } else {
    if (line.variant_id && qty > line.qty) {
      const left = await available(line.variant_id);
      if (qty > left) return { ok: false, message: left > 0 ? `Only ${left} left.` : "Sold out." };
    }
    await supabaseAdmin.from("cart_lines").update({ qty }).eq("id", line.id);
  }
  done();
  return { ok: true, count: await countLines(line.cart_id) };
}

export async function removeLine(lineId: string): Promise<BagResult> {
  return updateLineQty(lineId, 0);
}

export type CodeResult = { ok: boolean; message?: string };

export async function applyDiscountCode(raw: string): Promise<CodeResult> {
  const code = raw.trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, message: "Enter a code." };
  const cartId = await findOpenCartId();
  if (!cartId) return { ok: false, message: "Your bag is empty." };

  await supabaseAdmin.from("carts").update({ discount_code: code }).eq("id", cartId);
  const { data } = await supabaseAdmin.rpc("quote_cart", { p_cart_id: cartId });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const disc = (data as any)?.discount;
  if (!disc?.ok) {
    await supabaseAdmin.from("carts").update({ discount_code: null }).eq("id", cartId);
    return { ok: false, message: disc?.message ?? "That code isn't valid." };
  }
  done();
  return { ok: true };
}

export async function removeDiscountCode(): Promise<CodeResult> {
  const cartId = await findOpenCartId();
  if (cartId) await supabaseAdmin.from("carts").update({ discount_code: null }).eq("id", cartId);
  done();
  return { ok: true };
}

export async function setFreeSamples(productIds: string[]): Promise<CodeResult> {
  const parsed = z.array(z.string().uuid()).max(5).safeParse(productIds);
  if (!parsed.success) return { ok: false, message: "Choose up to two samples." };
  const cartId = await findOpenCartId();
  if (!cartId) return { ok: false, message: "Your bag is empty." };
  const { data: s } = await supabaseAdmin.from("settings").select("value").eq("key", "samples").single();
  const max = Number((s?.value as { free_per_order?: number })?.free_per_order ?? 2);
  // Free samples are of our own perfumes only (designer samples are sold, in pick-your-own sets).
  const ids = [...new Set(parsed.data)];
  const { data: own } = ids.length
    ? await supabaseAdmin.from("products").select("id").in("id", ids).eq("shelf", "own").eq("status", "published")
    : { data: [] };
  const allowed = new Set((own ?? []).map((p) => p.id));
  await supabaseAdmin.from("carts").update({ free_samples: ids.filter((id) => allowed.has(id)).slice(0, max) }).eq("id", cartId);
  done();
  return { ok: true };
}

const giftSchema = z.object({
  wrap: z.boolean().default(false),
  message: z.string().trim().max(200).optional(),
  hide_prices: z.boolean().default(false),
  recipient: z.object({ name: z.string().trim().max(80).optional(), phone: z.string().trim().max(20).optional() }).optional(),
});

export async function setGiftOptions(input: z.input<typeof giftSchema>): Promise<CodeResult> {
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const cartId = await findOpenCartId();
  if (!cartId) return { ok: false, message: "Your bag is empty." };
  await supabaseAdmin.from("carts").update({ gift: parsed.data }).eq("id", cartId);
  done();
  return { ok: true };
}

export type DrawerBag = {
  lines: import("@/lib/data/bag").BagLine[];
  count: number;
  subtotal: number;
  listSubtotal: number;
  total: number;
  hasProblems: boolean;
  cutoff: string | null;
  upsell: { slug: string; name: string; vials: number | null; vialMl: number | null; price: number | null; image: string | null } | null;
};

/** What the bag drawer shows: the lines, totals and the discovery-set add-on (when it isn't in the bag). */
export async function readBag(): Promise<DrawerBag> {
  const [{ getBag }, { getSettings }, { getBundles }, { clock }] = await Promise.all([
    import("@/lib/data/bag"),
    import("@/lib/data/settings"),
    import("@/lib/data/bundles"),
    import("@/lib/format"),
  ]);
  const [bag, settings, discovery] = await Promise.all([getBag(), getSettings(), getBundles("discovery_fixed")]);
  const set = discovery.find((b) => !b.soldOut && b.price);
  const inBag = set && bag.lines.some((l) => l.kind === "bundle" && l.href === "/discovery");
  return {
    lines: bag.lines,
    count: bag.lines.reduce((n, l) => n + l.qty, 0),
    subtotal: bag.quote.subtotal,
    listSubtotal: bag.quote.listSubtotal,
    total: bag.quote.total,
    hasProblems: bag.hasProblems,
    cutoff: settings.delivery?.methods?.some((m) => m.id === "same-day") ? clock(settings.delivery.same_day_cutoff) : null,
    upsell: set && !inBag && bag.lines.length > 0 ? { slug: set.slug, name: set.name, vials: set.vials, vialMl: set.vialMl, price: set.price, image: set.imageUrl ?? "/images/home/discovery-vials.jpg" } : null,
  };
}

export type SaveResult = { ok: true } | { ok: false; signIn: string } | { ok: false; message: string };

/** "Save for later": keep the product in the wishlist (never toggles it off), then take the line out of the bag. */
export async function saveLineForLater(lineId: string, returnTo: string): Promise<SaveResult> {
  if (!z.string().uuid().safeParse(lineId).success) return { ok: false, message: "That item is no longer in your bag." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const back = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/bag";
  if (!auth.user) return { ok: false, signIn: `/account/sign-in?next=${encodeURIComponent(back)}` };
  const line = await ownLine(lineId);
  if (!line?.variant_id) return { ok: false, message: "That item is no longer in your bag." };
  const { data: v } = await supabaseAdmin.from("variants").select("product_id, products(from_price_ngn)").eq("id", line.variant_id).single();
  if (!v) return { ok: false, message: "That item is no longer available." };
  const price = (v.products as unknown as { from_price_ngn: number | null } | null)?.from_price_ngn ?? null;
  const { error } = await supabase
    .from("wishlist_items")
    .upsert({ user_id: auth.user.id, product_id: v.product_id, price_when_saved_ngn: price }, { onConflict: "user_id,product_id", ignoreDuplicates: true });
  if (error) return { ok: false, message: "We couldn't save that. Try again." };
  await supabaseAdmin.from("cart_lines").delete().eq("id", line.id);
  revalidatePath("/account/wishlist");
  done();
  return { ok: true };
}
