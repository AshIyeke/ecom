"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import { issueRefund, type RefundHow } from "@/lib/admin/refund";
import { staffMoves, type OrderStatus } from "@/lib/domain/order-status";
import { processOutbox } from "@/lib/notify/send";

/** `at` marks a success, so entry forms (stock movements) can clear themselves for the next one. */
export type AdminFormState = { ok?: boolean; error?: string; message?: string; at?: number };

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function loadOrder(id: string) {
  const { data } = await supabaseAdmin.from("orders").select("id, number, status, delivery_method, total_ngn").eq("id", id).maybeSingle();
  return data;
}

function sendSoon() {
  after(() => processOutbox().catch((e) => console.error("outbox", e)));
}

/** Moves an order one step along (the SQL function checks the move again and sends the message). */
export async function moveOrder(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const order = await loadOrder(str(form, "orderId"));
  if (!order) return { error: "Order not found." };
  const to = str(form, "to") as OrderStatus;
  const move = staffMoves(order.status, order.delivery_method).find((m) => m.to === to);
  if (!move) return { error: "That step isn't open for this order any more. Reload the page." };
  // Cancelling is for owners and managers; fulfilment can move parcels along.
  if (to === "cancelled" && staff.role === "fulfilment") return { error: "Ask a manager to cancel orders." };
  const note = str(form, "note") || null;
  if (move.needsNote && !note) return { error: "Add a short reason first." };

  if (to === "with_rider") {
    const { data: d } = await supabaseAdmin.from("deliveries").select("rider_first_name, rider_phone, courier").eq("order_id", order.id).maybeSingle();
    if (!d?.rider_first_name || !d?.rider_phone) return { error: "Add the rider's first name and phone first: the shopper gets them in the message." };
  }

  const { error } = await supabaseAdmin.rpc("transition_order", { p_order_id: order.id, p_to: to, p_actor: staff.user.id, p_actor_kind: "staff", p_note: note ?? undefined });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, `order.${to}`, "order", order.number, { from: order.status, to, note });

  // A paid order that is cancelled gets its money back straight away (Paystack, full amount).
  let message = `${order.number}: ${move.label.toLowerCase()} done.`;
  if (to === "cancelled" && order.status === "paid") {
    const how = (str(form, "refundHow") || "paystack") as RefundHow;
    const r = await issueRefund({ orderId: order.id, amount: order.total_ngn, how, reason: note ?? "Cancelled", actorId: staff.user.id });
    if ("error" in r) {
      message = `Cancelled, but the refund didn't go through: ${r.error} Refund it from this page.`;
    } else {
      await supabaseAdmin.rpc("transition_order", { p_order_id: order.id, p_to: "refunded", p_actor: staff.user.id, p_actor_kind: "staff", p_note: `Refund (${how})` });
      await audit({ id: staff.user.id, role: staff.role }, "order.refund", "order", order.number, { amount: order.total_ngn, how, code: r.code });
      message = `Cancelled and refunded${r.code ? ` as store credit ${r.code}` : ""}.`;
    }
  }
  sendSoon();
  revalidatePath(`/admin/orders/${order.number}`);
  revalidatePath("/admin/orders");
  return { ok: true, message };
}

/** Refund for a cancelled order whose automatic refund failed. Returns are refunded from the returns screen. */
export async function refundCancelledOrder(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner", "manager"]);
  const order = await loadOrder(str(form, "orderId"));
  if (!order || order.status !== "cancelled") return { error: "Only cancelled orders are refunded here." };
  const how = str(form, "refundHow") as RefundHow;
  if (!["paystack", "store_credit", "manual"].includes(how)) return { error: "Choose how to refund." };
  const r = await issueRefund({ orderId: order.id, amount: order.total_ngn, how, reason: "Cancelled order", actorId: staff.user.id });
  if ("error" in r) return { error: r.error };
  await supabaseAdmin.rpc("transition_order", { p_order_id: order.id, p_to: "refunded", p_actor: staff.user.id, p_actor_kind: "staff", p_note: `Refund (${how})` });
  await audit({ id: staff.user.id, role: staff.role }, "order.refund", "order", order.number, { amount: order.total_ngn, how, code: r.code });
  sendSoon();
  revalidatePath(`/admin/orders/${order.number}`);
  return { ok: true, message: r.code ? `Store credit ${r.code} issued.` : "Refund recorded." };
}

const deliverySchema = z.object({
  courier: z.string().max(60),
  riderFirstName: z.string().max(40),
  riderPhone: z.string().max(20).refine((s) => !s || /^\+?[\d\s-]{7,20}$/.test(s), "Check the phone number."),
  trackingUrl: z.string().max(300).refine((s) => !s || /^https:\/\//.test(s), "Tracking link must start with https://"),
});

export async function saveDelivery(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const order = await loadOrder(str(form, "orderId"));
  if (!order) return { error: "Order not found." };
  const parsed = deliverySchema.safeParse({ courier: str(form, "courier"), riderFirstName: str(form, "riderFirstName"), riderPhone: str(form, "riderPhone"), trackingUrl: str(form, "trackingUrl") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const row = { courier: v.courier || null, rider_first_name: v.riderFirstName || null, rider_phone: v.riderPhone || null, tracking_url: v.trackingUrl || null };
  const { data: existing } = await supabaseAdmin.from("deliveries").select("id").eq("order_id", order.id).maybeSingle();
  const { error } = existing
    ? await supabaseAdmin.from("deliveries").update(row).eq("id", existing.id)
    : await supabaseAdmin.from("deliveries").insert({ ...row, order_id: order.id, method: order.delivery_method, booked_at: new Date().toISOString() });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "order.delivery", "order", order.number, row);
  revalidatePath(`/admin/orders/${order.number}`);
  return { ok: true, message: "Delivery details saved." };
}

export async function saveStaffNote(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const order = await loadOrder(str(form, "orderId"));
  if (!order) return { error: "Order not found." };
  const note = str(form, "note").slice(0, 2000) || null;
  const { error } = await supabaseAdmin.from("orders").update({ staff_notes: note }).eq("id", order.id);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "order.note", "order", order.number, { note });
  revalidatePath(`/admin/orders/${order.number}`);
  return { ok: true, message: "Note saved." };
}

/** Templates staff may send again from an order, by status reached. */
const RESENDABLE: Record<string, OrderStatus[]> = {
  order_confirmed: ["paid", "packed", "with_rider", "ready_to_collect", "delivered"],
  awaiting_transfer: ["awaiting_payment"],
  payment_link: ["awaiting_payment"],
  out_for_delivery: ["with_rider"],
  ready_to_collect: ["ready_to_collect"],
};

export async function resendMessage(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const { data: o } = await supabaseAdmin.from("orders").select("id, number, status, email, phone, user_id, whatsapp_updates, sms_updates").eq("id", str(form, "orderId")).maybeSingle();
  if (!o) return { error: "Order not found." };
  const template = str(form, "template");
  if (!RESENDABLE[template]?.includes(o.status)) return { error: "That message doesn't fit this order now." };
  const { error } = await supabaseAdmin.rpc("enqueue_notification", {
    p_template: template, p_payload: { order_id: o.id, number: o.number }, p_email: o.email, p_phone: o.phone ?? undefined,
    p_user_id: o.user_id ?? undefined, p_order_id: o.id, p_dedupe: `${template}:${o.number}:resend:${Date.now()}`,
    p_whatsapp_ok: o.whatsapp_updates, p_sms_ok: o.sms_updates,
  });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "order.resend", "order", o.number, { template });
  sendSoon();
  return { ok: true, message: `Sent again to ${o.email}.` };
}

