import "server-only";

import { after } from "next/server";
import { processOutbox } from "@/lib/notify/send";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyTransaction } from "./paystack";

export type ConfirmOutcome = "paid" | "duplicate" | "mismatch" | "late" | "not_found" | "pending" | "failed";

/**
 * Asks Paystack about a reference (server to server) and records the payment.
 * Safe to call from the webhook, the callback page and the transfer page:
 * mark_order_paid is idempotent and checks amount and currency.
 */
export async function confirmPayment(reference: string): Promise<ConfirmOutcome> {
  let tx;
  try {
    tx = await verifyTransaction(reference);
  } catch (e) {
    console.warn("verify", reference, e);
    return "pending";
  }
  if (tx.status === "success") {
    const { data, error } = await supabaseAdmin.rpc("mark_order_paid", {
      p_reference: tx.reference,
      p_amount_ngn: Math.round(tx.amount / 100),
      p_currency: tx.currency,
      p_channel: tx.channel,
      p_raw: tx as never,
    });
    if (error) throw new Error(`mark_order_paid: ${error.message}`);
    if (data === "paid" || data === "mismatch" || data === "late") after(() => processOutbox().catch((e) => console.error("outbox", e)));
    return data as ConfirmOutcome;
  }
  if (tx.status === "failed" || tx.status === "abandoned" || tx.status === "reversed") {
    await supabaseAdmin.from("payments").update({ status: tx.status === "reversed" ? "reversed" : tx.status === "failed" ? "failed" : "abandoned" }).eq("reference", reference).eq("status", "pending");
    return "failed";
  }
  return "pending";
}
