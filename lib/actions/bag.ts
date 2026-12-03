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
