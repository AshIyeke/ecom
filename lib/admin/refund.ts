import "server-only";

import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { refundTransaction } from "@/lib/payments/paystack";

export type RefundHow = "paystack" | "store_credit" | "manual";

/**
 * Sends money back for an order (cancellation or return) and records it in `refunds`.
 * Paystack: refund the successful payment. Store credit: a one-use code worth the amount.
 * Manual: staff paid it outside Paystack (e.g. bank transfer); recorded only.
 * Returns an error message, or null when it went through.
 */
export async function issueRefund(input: {
  orderId: string;
  returnId?: string | null;
  amount: number;
  how: RefundHow;
  reason: string;
  actorId: string;
}): Promise<{ error: string } | { ok: true; code?: string }> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) return { error: "Refund amount must be more than zero." };
  const { data: order } = await supabaseAdmin.from("orders").select("id, number, email, user_id, total_ngn").eq("id", input.orderId).single();
  if (!order) return { error: "Order not found." };

  const { data: earlier } = await supabaseAdmin.from("refunds").select("amount_ngn, status").eq("order_id", order.id).neq("status", "failed");
  const already = (earlier ?? []).reduce((s, r) => s + r.amount_ngn, 0);
  if (already + input.amount > order.total_ngn) {
    return { error: `That would refund more than the order total. Already refunded: ₦${already.toLocaleString("en-NG")}.` };
  }

  const base = { order_id: order.id, return_id: input.returnId ?? null, amount_ngn: input.amount, reason: input.reason, created_by: input.actorId };

  if (input.how === "paystack") {
    const { data: pay } = await supabaseAdmin
      .from("payments").select("reference").eq("order_id", order.id).eq("status", "success").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!pay) return { error: "No successful Paystack payment on this order. Use store credit or record a manual refund." };
    try {
      await refundTransaction(pay.reference, input.amount);
    } catch (e) {
      return { error: `Paystack refused the refund: ${e instanceof Error ? e.message : String(e)}` };
    }
    await supabaseAdmin.from("refunds").insert({ ...base, destination: "original_method", status: "processing", provider_reference: pay.reference, working_days: 10 });
    return { ok: true };
  }

  if (input.how === "store_credit") {
    const code = `CREDIT-${randomBytes(3).toString("hex").toUpperCase()}`;
    const { error } = await supabaseAdmin.from("discount_codes").insert({
      code, type: "store_credit", value: input.amount, max_uses: 1, max_uses_per_customer: 1,
      user_id: order.user_id, email: order.email, origin_order_id: order.id, created_by: input.actorId,
      ends_at: new Date(Date.now() + 365 * 86400_000).toISOString(), note: `Store credit for ${order.number}`,
    });
    if (error) return { error: error.message };
    await supabaseAdmin.from("refunds").insert({ ...base, destination: "store_credit", status: "processed", store_credit_code: code, processed_at: new Date().toISOString() });
    return { ok: true, code };
  }

  await supabaseAdmin.from("refunds").insert({ ...base, destination: "bank_transfer", status: "processed", processed_at: new Date().toISOString() });
  return { ok: true };
}
