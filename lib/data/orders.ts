import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkOrderToken } from "@/lib/order-link";
import { staffRoleOf } from "@/lib/auth/guards";
import type { Database } from "@/types/database";

export type OrderStatus = Database["public"]["Enums"]["order_status"];

export type OrderView = {
  id: string;
  number: string;
  status: OrderStatus;
  email: string;
  phone: string | null;
  firstName: string | null;
  lastName: string | null;
  placedAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  expiresAt: string | null;
  deliveryMethod: string;
  deliveryWindow: string | null;
  deliveryDate: string | null;
  address: { street?: string; area?: string; state?: string; country?: string; landmark?: string } | null;
  gift: { wrap?: boolean; message?: string; hide_prices?: boolean };
  paymentMethod: string | null;
  whatsappUpdates: boolean;
  subtotal: number;
  discount: number;
  discountCode: string | null;
  deliveryFee: number;
  giftWrap: number;
  total: number;
  vatIncluded: number;
  cancelReason: string | null;
  lines: {
    id: string;
    parentId: string | null;
    name: string;
    productSlug: string | null;
    sizeMl: number | null;
    qty: number;
    unitPrice: number;
    lineTotal: number;
    isFreeSample: boolean;
  }[];
  events: { to: OrderStatus | null; kind: string; note: string | null; at: string }[];
  delivery: { riderFirstName: string | null; riderPhone: string | null; trackingUrl: string | null } | null;
  transferAccount: { bank: string; accountName: string; accountNumber: string; expiresAt: string } | null;
  paymentReference: string | null;
};

async function load(number: string): Promise<(OrderView & { userId: string | null }) | null> {
  const { data: o } = await supabaseAdmin
    .from("orders")
    .select(
      `id, number, status, email, phone, first_name, last_name, placed_at, paid_at, delivered_at, expires_at, delivery_method, delivery_window, delivery_date,
       address, gift, payment_method, whatsapp_updates, payment_reference, subtotal_ngn, discount_ngn, discount_code, delivery_fee_ngn, gift_wrap_ngn, total_ngn,
       vat_included_ngn, cancel_reason, user_id,
       order_lines ( id, parent_line_id, name, product_slug, size_ml, qty, unit_price_ngn, line_total_ngn, is_free_sample ),
       order_events ( to_status, kind, note, created_at ),
       deliveries ( rider_first_name, rider_phone, tracking_url, created_at ),
       payments ( reference, transfer_account, created_at )`,
    )
    .eq("number", number.toUpperCase())
    .maybeSingle();
  if (!o) return null;
  const pay = [...(o.payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)).find((p) => p.reference === o.payment_reference);
  const del = [...(o.deliveries ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return {
    id: o.id,
    userId: o.user_id,
    number: o.number,
    status: o.status,
    email: o.email,
    phone: o.phone,
    firstName: o.first_name,
    lastName: o.last_name,
    placedAt: o.placed_at,
    paidAt: o.paid_at,
    deliveredAt: o.delivered_at,
    expiresAt: o.expires_at,
    deliveryMethod: o.delivery_method,
    deliveryWindow: o.delivery_window,
    deliveryDate: o.delivery_date,
    address: o.address as OrderView["address"],
    gift: (o.gift ?? {}) as OrderView["gift"],
    paymentMethod: o.payment_method,
    whatsappUpdates: !!o.whatsapp_updates,
    paymentReference: o.payment_reference,
    subtotal: o.subtotal_ngn,
    discount: o.discount_ngn,
    discountCode: o.discount_code,
    deliveryFee: o.delivery_fee_ngn,
    giftWrap: o.gift_wrap_ngn,
    total: o.total_ngn,
    vatIncluded: o.vat_included_ngn,
    cancelReason: o.cancel_reason,
    lines: (o.order_lines ?? []).map((l) => ({
        id: l.id,
        parentId: l.parent_line_id,
        name: l.name,
        productSlug: l.product_slug,
        sizeMl: l.size_ml === null ? null : Number(l.size_ml),
        qty: l.qty,
        unitPrice: l.unit_price_ngn,
        lineTotal: l.line_total_ngn,
        isFreeSample: l.is_free_sample,
      })),
    events: [...(o.order_events ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((e) => ({ to: e.to_status, kind: e.kind, note: e.note, at: e.created_at })),
    delivery: del ? { riderFirstName: del.rider_first_name, riderPhone: del.rider_phone, trackingUrl: del.tracking_url } : null,
    transferAccount: (pay?.transfer_account as OrderView["transferAccount"]) ?? null,
  };
}

/**
 * An order for whoever is looking: its owner, staff, or anyone holding the
 * signed link from checkout. Everyone else gets null (shown as not found).
 */
export async function getOrderForViewer(number: string, token?: string | null): Promise<OrderView | null> {
  const order = await load(number);
  if (!order) return null;
  if (checkOrderToken(order.number, token)) return strip(order);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user && (auth.user.id === order.userId || staffRoleOf(auth.user))) return strip(order);
  return null;
}

/** Track page: order number plus the email it was placed with. */
/** Track an order: its number plus the email or phone it was placed with (phones compared on the last 10 digits). */
export async function findOrderByNumberAndContact(number: string, contact: string): Promise<OrderView | null> {
  const order = await load(number.trim());
  if (!order) return null;
  const c = contact.trim().toLowerCase();
  const digits = (v: string | null) => (v ?? "").replace(/\D/g, "").slice(-10);
  const ok = c.includes("@") ? order.email.toLowerCase() === c : digits(c).length === 10 && digits(order.phone) === digits(c);
  return ok ? strip(order) : null;
}

function strip(o: OrderView & { userId: string | null }): OrderView {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { userId, ...rest } = o;
  return rest;
}

/**
 * Whole order for system jobs (emails, cron). No viewer check: never call this
 * from a page or action that returns data to the browser.
 */
export async function getOrderForSystem(number: string): Promise<(OrderView & { userId: string | null }) | null> {
  return load(number);
}
