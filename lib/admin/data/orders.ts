import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { getOrderForSystem } from "@/lib/data/orders";
import { ORDER_TABS, type OrderStatus } from "@/lib/domain/order-status";

export const PAGE_SIZE = 30;

export type OrderRow = {
  id: string;
  number: string;
  status: OrderStatus;
  name: string;
  email: string;
  phone: string | null;
  total: number;
  placedAt: string;
  deliveryMethod: string;
  deliveryWindow: string | null;
  deliveryDate: string | null;
  paymentMethod: string | null;
  items: number;
  gift: boolean;
};

/** Callers must have checked the staff role first. */
export async function listOrders({ tab, q, page }: { tab: string; q: string; page: number }) {
  const t = ORDER_TABS.find((x) => x.key === tab) ?? ORDER_TABS[0];
  let query = supabaseAdmin
    .from("orders")
    .select("id, number, status, first_name, last_name, email, phone, total_ngn, placed_at, delivery_method, delivery_window, delivery_date, payment_method, gift, order_lines(qty, is_free_sample)", { count: "exact" });
  if (t.statuses) query = query.in("status", t.statuses);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) {
    const digits = term.replace(/\D/g, "");
    const ors = [`number.ilike.%${term}%`, `email.ilike.%${term}%`, `first_name.ilike.%${term}%`, `last_name.ilike.%${term}%`];
    if (digits.length >= 4) ors.push(`phone.ilike.%${digits.slice(-10)}%`);
    query = query.or(ors.join(","));
  }
  // Work queues oldest first (first in, first packed); history newest first.
  const oldestFirst = ["to-pack", "to-send", "out"].includes(t.key);
  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await query.order("placed_at", { ascending: oldestFirst }).range(from, from + PAGE_SIZE - 1);

  const rows: OrderRow[] = (data ?? []).map((o) => ({
    id: o.id,
    number: o.number,
    status: o.status,
    name: [o.first_name, o.last_name].filter(Boolean).join(" ") || o.email,
    email: o.email,
    phone: o.phone,
    total: o.total_ngn,
    placedAt: o.placed_at,
    deliveryMethod: o.delivery_method,
    deliveryWindow: o.delivery_window,
    deliveryDate: o.delivery_date,
    paymentMethod: o.payment_method,
    items: (o.order_lines ?? []).filter((l) => !l.is_free_sample).reduce((s, l) => s + l.qty, 0),
    gift: !!(o.gift as { wrap?: boolean } | null)?.wrap,
  }));
  return { rows, total: count ?? 0, tab: t.key };
}

export async function orderTabCounts(): Promise<Record<string, number>> {
  const { data } = await supabaseAdmin.from("orders").select("status").in("status", ["paid", "packed", "with_rider", "ready_to_collect", "awaiting_payment"]);
  const by = (s: OrderStatus[]) => (data ?? []).filter((o) => s.includes(o.status)).length;
  return { "to-pack": by(["paid"]), "to-send": by(["packed"]), out: by(["with_rider", "ready_to_collect"]), awaiting: by(["awaiting_payment"]) };
}

export async function getAdminOrder(number: string) {
  const order = await getOrderForSystem(number);
  if (!order) return null;
  const [extra, payments, refunds, returns, events, lines] = await Promise.all([
    supabaseAdmin.from("orders").select("staff_notes, customer_note, source, delivery_zone, whatsapp_updates, sms_updates, pick_list_printed_at, packed_at, dispatched_at").eq("id", order.id).single(),
    supabaseAdmin.from("payments").select("reference, provider, channel, amount_ngn, status, verified_at, created_at").eq("order_id", order.id).order("created_at"),
    supabaseAdmin.from("refunds").select("id, amount_ngn, destination, status, provider_reference, store_credit_code, reason, created_at, processed_at").eq("order_id", order.id).order("created_at"),
    supabaseAdmin.from("returns").select("number, status, refund_ngn").eq("order_id", order.id),
    supabaseAdmin.from("order_events").select("kind, from_status, to_status, note, actor_kind, created_at").eq("order_id", order.id).order("created_at"),
    supabaseAdmin.from("order_lines").select("id, sku, batch_id, variant_id").eq("order_id", order.id),
  ]);
  const { data: delivery } = await supabaseAdmin.from("deliveries").select("courier, courier_reference, rider_first_name, rider_phone, tracking_url, attempts, failed_reason").eq("order_id", order.id).maybeSingle();
  const skus = new Map((lines.data ?? []).map((l) => [l.id, l.sku]));
  return {
    ...order,
    staffNotes: extra.data?.staff_notes ?? null,
    customerNote: extra.data?.customer_note ?? null,
    source: extra.data?.source ?? "web",
    zone: extra.data?.delivery_zone ?? null,
    whatsappUpdates: !!extra.data?.whatsapp_updates,
    pickListPrintedAt: extra.data?.pick_list_printed_at ?? null,
    payments: payments.data ?? [],
    refunds: refunds.data ?? [],
    returns: returns.data ?? [],
    log: events.data ?? [],
    deliveryFull: delivery,
    skuFor: (lineId: string) => skus.get(lineId) ?? null,
  };
}
export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;
