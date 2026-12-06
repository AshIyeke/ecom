"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findOpenCartId, getBag, type Quote } from "@/lib/data/bag";
import { addressSnapshot, checkoutSchema, DELIVERY_IDS, type CheckoutInput } from "@/lib/domain/checkout";
import { startPayment } from "@/lib/payments/start";
import { orderToken } from "@/lib/order-link";
import type { Database } from "@/types/database";

/** Re-prices the bag for a delivery method (summary on the checkout page). */
export async function getCheckoutQuote(method: string | null): Promise<Quote | null> {
  const m = method && (DELIVERY_IDS as readonly string[]).includes(method) ? method : null;
  const bag = await getBag(m);
  return bag.cartId ? bag.quote : null;
}

export type PlaceOrderResult =
  | { ok: true; redirect: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string>; bagChanged?: boolean };

export async function placeOrder(input: CheckoutInput): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "form");
      fieldErrors[k] ??= issue.message;
    }
    return { ok: false, message: "Check the fields marked below.", fieldErrors };
  }
  const d = parsed.data;

  const cartId = await findOpenCartId();
  if (!cartId) return { ok: false, message: "Your bag is empty.", bagChanged: true };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) await supabaseAdmin.from("carts").update({ user_id: auth.user.id }).eq("id", cartId).is("user_id", null);
  await supabaseAdmin.from("carts").update({ marketing_consent: d.marketing }).eq("id", cartId);

  // A second checkout from the same bag replaces the first unpaid order.
  await supabaseAdmin.rpc("supersede_unpaid_orders", { p_cart_id: cartId });

  const { data: placed, error } = await supabaseAdmin.rpc("place_order", {
    p_cart_id: cartId,
    p_contact: {
      email: d.email,
      phone: d.phone,
      first_name: d.first_name,
      last_name: d.last_name,
      whatsapp_updates: d.whatsapp_updates,
      sms_updates: false,
    },
    p_address: addressSnapshot(d) as never,
    p_delivery: { method: d.delivery },
    p_payment_method: d.payment as Database["public"]["Enums"]["payment_method"],
  });

  if (error) {
    if (error.message.startsWith("BAG_CHANGED")) {
      revalidatePath("/bag");
      return { ok: false, message: "Something in your bag changed while you were checking out. Review your bag and try again.", bagChanged: true };
    }
    if (error.message.startsWith("CODE_INVALID:")) {
      return { ok: false, message: error.message.replace("CODE_INVALID:", "").trim() };
    }
    console.error("place_order", error);
    return { ok: false, message: "We couldn't place your order. Nothing was charged. Try again in a moment." };
  }

  const order = placed as { order_id: string; number: string; total_ngn: number; email: string; expires_at: string };
  if (d.note) await supabaseAdmin.from("orders").update({ customer_note: d.note }).eq("id", order.order_id);

  // Marketing consent is recorded separately from the order (NDPA).
  if (d.marketing) {
    await supabaseAdmin.from("consent_log").insert({ user_id: auth.user?.id ?? null, email: d.email, purpose: "marketing_email", channel: "email", granted: true, source: "checkout" });
  }

  const token = orderToken(order.number);
  const thanks = `/order/${order.number}/thanks?t=${token}`;

  if (order.total_ngn <= 0) {
    // Fully covered by a code or credit: nothing to collect.
    const ref = `${order.number}-FREE`;
    await supabaseAdmin.from("payments").insert({ order_id: order.order_id, provider: "none", reference: ref, channel: "credit", amount_ngn: 0 });
    await supabaseAdmin.rpc("mark_order_paid", { p_reference: ref, p_amount_ngn: 0, p_currency: "NGN", p_channel: "credit", p_raw: {} });
    revalidatePath("/", "layout");
    return { ok: true, redirect: thanks };
  }

  const started = await startPayment(order, d.payment);
  if (!started.ok) return { ok: false, message: started.message.replace("Nothing was charged; try again", "Your bag is saved; try again") };
  return started;
}
