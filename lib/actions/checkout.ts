"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { enqueue, processOutbox } from "@/lib/notify/send";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findOpenCartId, getBag, type Quote } from "@/lib/data/bag";
import { addressSnapshot, checkoutSchema, DELIVERY_IDS, type CheckoutInput } from "@/lib/domain/checkout";
import { createTransferCharge, initializeTransaction } from "@/lib/payments/paystack";
import { orderToken, siteUrl } from "@/lib/order-link";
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

  const reference = `${order.number}-${Date.now().toString(36).toUpperCase()}`;
  const { error: payErr } = await supabaseAdmin.from("payments").insert({
    order_id: order.order_id,
    provider: "paystack",
    reference,
    channel: d.payment,
    amount_ngn: order.total_ngn,
  });
  if (payErr) {
    console.error("payments insert", payErr);
    return { ok: false, message: "We couldn't start the payment. Nothing was charged. Try again." };
  }
  await supabaseAdmin.from("orders").update({ payment_reference: reference }).eq("id", order.order_id);
  const metadata = { order_id: order.order_id, order_number: order.number };

  try {
    if (d.payment === "bank_transfer") {
      try {
        const account = await createTransferCharge({
          email: order.email,
          amountNgn: order.total_ngn,
          reference,
          expiresAt: new Date(order.expires_at),
          metadata,
        });
        await supabaseAdmin.from("payments").update({ transfer_account: account }).eq("reference", reference);
        // Account details by email too, in case they close the page.
        await enqueue({ template: "awaiting_transfer", payload: { order_id: order.order_id, number: order.number }, email: order.email, orderId: order.order_id, dedupe: `awaiting_transfer:${order.number}` });
        after(() => processOutbox({ orderId: order.order_id }).catch((e) => console.error("outbox", e)));
        return { ok: true, redirect: `/checkout/transfer?order=${order.number}&t=${token}` };
      } catch (e) {
        // Fall back to Paystack's own transfer screen.
        console.warn("transfer charge failed, using hosted checkout", e);
      }
    }
    const init = await initializeTransaction({
      email: order.email,
      amountNgn: order.total_ngn,
      reference,
      callbackUrl: `${siteUrl()}${thanks}`,
      channels: [d.payment],
      metadata,
    });
    return { ok: true, redirect: init.authorization_url };
  } catch (e) {
    console.error("paystack initialize", e);
    return { ok: false, message: "The payment page didn't open. Your bag is saved; try again, or choose another way to pay." };
  }
}
