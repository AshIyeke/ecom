import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue, type ProductView } from "./catalogue";
import type { OrderStatus } from "./orders";

/** Signed-in shopper for account pages; sends everyone else to sign in. */
export const getAccountUser = cache(async (next = "/account"): Promise<User> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`);
  return data.user;
});

export type Profile = {
  firstName: string | null;
  lastName: string | null;
  email: string;
  phone: string | null;
  birthday: string | null;
  marketing: { email: boolean; sms: boolean; whatsapp: boolean };
  orderUpdates: { email: boolean; sms: boolean; whatsapp: boolean };
  scentProfile: unknown;
};

export const getProfile = cache(async (): Promise<Profile> => {
  const user = await getAccountUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("first_name, last_name, email, phone, birthday, marketing_consent, order_updates, scent_profile")
    .eq("id", user.id)
    .maybeSingle();
  const flags = (v: unknown, d: boolean) => {
    const o = (v ?? {}) as Record<string, boolean>;
    return { email: o.email ?? d, sms: o.sms ?? false, whatsapp: o.whatsapp ?? false };
  };
  return {
    firstName: data?.first_name ?? null,
    lastName: data?.last_name ?? null,
    email: data?.email ?? user.email ?? "",
    phone: data?.phone ?? null,
    birthday: data?.birthday ?? null,
    marketing: flags(data?.marketing_consent, false),
    orderUpdates: flags(data?.order_updates, true),
    scentProfile: data?.scent_profile ?? null,
  };
});

export type OrderSummary = {
  number: string;
  status: OrderStatus;
  placedAt: string;
  deliveredAt: string | null;
  deliveryMethod: string;
  deliveryWindow: string | null;
  area: string | null;
  cancelReason: string | null;
  total: number;
  itemNames: string[];
  itemCount: number;
  /** Same shape as OrderView lines, for photos (`orderProducts`). */
  lines: { id: string; parentId: string | null; name: string; productSlug: string | null; sizeMl: number | null; qty: number; unitPrice: number; lineTotal: number; isFreeSample: boolean }[];
};

/** Own orders, newest first. Orders quietly replaced by a new checkout are left out. */
export async function getMyOrders(limit = 50): Promise<OrderSummary[]> {
  const user = await getAccountUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("number, status, placed_at, delivered_at, delivery_method, delivery_window, address, total_ngn, cancel_reason, order_lines ( id, name, qty, parent_line_id, is_free_sample, product_slug, size_ml, unit_price_ngn, line_total_ngn )")
    .eq("user_id", user.id)
    .order("placed_at", { ascending: false })
    .limit(limit);
  return (data ?? [])
    .filter((o) => !(o.status === "cancelled" && o.cancel_reason === "Replaced by a new checkout"))
    .map((o) => {
      const top = (o.order_lines ?? []).filter((l) => !l.parent_line_id && !l.is_free_sample);
      return {
        number: o.number,
        status: o.status,
        placedAt: o.placed_at,
        deliveredAt: o.delivered_at,
        deliveryMethod: o.delivery_method,
        deliveryWindow: o.delivery_window,
        area: (o.address as { area?: string } | null)?.area ?? null,
        cancelReason: o.cancel_reason,
        total: o.total_ngn,
        itemNames: top.map((l) => l.name),
        itemCount: top.reduce((n, l) => n + l.qty, 0),
        lines: (o.order_lines ?? []).map((l) => ({
          id: l.id,
          parentId: l.parent_line_id,
          name: l.name,
          productSlug: l.product_slug,
          sizeMl: l.size_ml,
          qty: l.qty,
          unitPrice: l.unit_price_ngn,
          lineTotal: l.line_total_ngn,
          isFreeSample: l.is_free_sample,
        })),
      };
    });
}

export type Refund = { amount: number; destination: string; status: string; workingDays: number | null; processedAt: string | null; createdAt: string };

export async function getRefunds(orderId: string): Promise<Refund[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("refunds")
    .select("amount_ngn, destination, status, working_days, processed_at, created_at")
    .eq("order_id", orderId)
    .order("created_at");
  return (data ?? []).map((r) => ({
    amount: r.amount_ngn,
    destination: r.destination,
    status: r.status,
    workingDays: r.working_days,
    processedAt: r.processed_at,
    createdAt: r.created_at,
  }));
}

export type Address = {
  id: string;
  label: string;
  recipientName: string | null;
  phone: string | null;
  street: string;
  area: string | null;
  state: string;
  country: string;
  landmark: string | null;
  isDefault: boolean;
};

export async function getAddresses(): Promise<Address[]> {
  await getAccountUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("addresses")
    .select("id, label, recipient_name, phone, street, area, state, country, landmark, is_default, created_at")
    .order("is_default", { ascending: false })
    .order("created_at");
  return (data ?? []).map((a) => ({
    id: a.id,
    label: a.label,
    recipientName: a.recipient_name,
    phone: a.phone,
    street: a.street,
    area: a.area,
    state: a.state,
    country: a.country,
    landmark: a.landmark,
    isDefault: a.is_default,
  }));
}

export type AlertView = { id: string; kind: string; createdAt: string; product: ProductView | null; sizeMl: number | null };

export async function getMyAlerts(): Promise<AlertView[]> {
  const user = await getAccountUser();
  const supabase = await createClient();
  const [{ data }, catalogue] = await Promise.all([
    supabase
      .from("stock_alerts")
      .select("id, kind, created_at, product_id, variant_id")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    getCatalogue(),
  ]);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  return (data ?? []).map((a) => {
    const product = byId.get(a.product_id) ?? null;
    return {
      id: a.id,
      kind: a.kind,
      createdAt: a.created_at,
      product,
      sizeMl: product?.variants.find((v) => v.id === a.variant_id)?.sizeMl ?? null,
    };
  });
}

export type WishlistItem = { product: ProductView; savedPrice: number | null; createdAt: string };

export async function getWishlist(): Promise<WishlistItem[]> {
  const user = await getAccountUser();
  const supabase = await createClient();
  const [{ data }, catalogue] = await Promise.all([
    supabase
      .from("wishlist_items")
      .select("product_id, price_when_saved_ngn, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getCatalogue(),
  ]);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  return (data ?? []).flatMap((w) => {
    const product = byId.get(w.product_id);
    return product ? [{ product, savedPrice: w.price_when_saved_ngn, createdAt: w.created_at }] : [];
  });
}
