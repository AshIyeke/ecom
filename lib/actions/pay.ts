"use server";

import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { checkOrderToken } from "@/lib/order-link";
import { startPayment, type StartResult } from "@/lib/payments/start";

const schema = z.object({ number: z.string().regex(/^OO-\d{4,7}$/), token: z.string().min(10).max(200), method: z.enum(["card", "bank_transfer"]) });

/** Pay-by-link (Figma 441:84): opens Paystack for an order staff took, using the signed link as the key. */
export async function payByLink(input: z.input<typeof schema>): Promise<StartResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success || !checkOrderToken(parsed.data.number, parsed.data.token)) return { ok: false, message: "This link isn't valid. Message us for a new one." };
  const { number, token, method } = parsed.data;
  const { data: o } = await supabaseAdmin.from("orders").select("id, number, status, total_ngn, email, expires_at").eq("number", number).maybeSingle();
  if (!o || o.status !== "awaiting_payment") return { ok: false, message: "This order can't be paid now. Refresh the page to see where it is." };
  if (!o.expires_at || new Date(o.expires_at).getTime() <= Date.now()) return { ok: false, message: "This link has ended. Refresh the page." };
  return startPayment({ order_id: o.id, number: o.number, total_ngn: o.total_ngn, email: o.email, expires_at: o.expires_at }, method, {
    returnPath: `/pay/${o.number}?t=${token}`,
  });
}
