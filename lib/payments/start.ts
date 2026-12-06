import "server-only";

import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { enqueue, processOutbox } from "@/lib/notify/send";
import { createTransferCharge, initializeTransaction, type Channel } from "@/lib/payments/paystack";
import { orderToken, siteUrl } from "@/lib/order-link";

export type PayableOrder = { order_id: string; number: string; total_ngn: number; email: string; expires_at: string };
export type StartResult = { ok: true; redirect: string } | { ok: false; message: string };

/**
 * Opens a Paystack payment for an unpaid order: a one-time transfer account (our own
 * payment window) or Paystack's hosted page for card/USSD. Used by checkout and by
 * the pay-by-link page. Only the webhook or a server-side verify marks it paid.
 */
export async function startPayment(order: PayableOrder, method: Channel, opts: { returnPath?: string } = {}): Promise<StartResult> {
  const token = orderToken(order.number);
  const returnPath = opts.returnPath ?? `/order/${order.number}/thanks?t=${token}`;
  const reference = `${order.number}-${Date.now().toString(36).toUpperCase()}`;
  const { error: payErr } = await supabaseAdmin.from("payments").insert({
    order_id: order.order_id,
    provider: "paystack",
    reference,
    channel: method,
    amount_ngn: order.total_ngn,
  });
  if (payErr) {
    console.error("payments insert", payErr);
    return { ok: false, message: "We couldn't start the payment. Nothing was charged. Try again." };
  }
  await supabaseAdmin.from("orders").update({ payment_reference: reference, payment_method: method }).eq("id", order.order_id);
  const metadata = { order_id: order.order_id, order_number: order.number };

  try {
    if (method === "bank_transfer") {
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
      callbackUrl: `${siteUrl()}${returnPath}`,
      channels: [method],
      metadata,
    });
    return { ok: true, redirect: init.authorization_url };
  } catch (e) {
    console.error("paystack initialize", e);
    return { ok: false, message: "The payment page didn't open. Nothing was charged; try again, or choose another way to pay." };
  }
}
