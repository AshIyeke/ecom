import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data/settings";

/** Lagos is UTC+1 all year (no DST). */
const LAGOS_OFFSET_MS = 3600_000;
export function lagosDayStart(d = new Date()): Date {
  const local = new Date(d.getTime() + LAGOS_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - LAGOS_OFFSET_MS);
}
export function lagosDayKey(iso: string): string {
  return new Date(new Date(iso).getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
}

type ProductName = { name: string; display_name: string | null; brands: { name: string } | null };
/** "Tom Ford Oud Wood": brand first, as on the shop's cards. */
export function productLabel(p: ProductName): string {
  const n = p.display_name ?? p.name;
  return p.brands?.name && !n.startsWith(p.brands.name) ? `${p.brands.name} ${n}` : n;
}

const SOLD = ["paid", "packed", "with_rider", "ready_to_collect", "delivered", "return_requested", "returned"] as const;

export type Overview = {
  today: { sales: number; orders: number };
  toPack: number;
  toSend: number;
  awaiting: number;
  openReturns: number;
  pendingReviews: number;
  lowStock: { variantId: string; name: string; sku: string; available: number; reorder: number }[];
  daily: { day: string; total: number; orders: number }[];
  top: { name: string; qty: number; revenue: number }[];
  finder: { results: number; days: number };
  range: number;
};

/** Callers must have checked the staff role first. */
export async function getOverview(rangeDays: number): Promise<Overview> {
  const db = supabaseAdmin;
  const todayStart = lagosDayStart();
  const since = new Date(todayStart.getTime() - (rangeDays - 1) * 86400_000);
  const settings = await getSettings();
  const lowUnder = settings.orders?.low_stock_under ?? 5;

  const [paidRange, counts, avail, finder, returns, reviews] = await Promise.all([
    db.from("orders").select("id, total_ngn, paid_at").in("status", [...SOLD]).gte("paid_at", since.toISOString()),
    db.from("orders").select("status").in("status", ["paid", "packed", "awaiting_payment"]),
    db.from("variant_availability").select("variant_id, available").lte("available", lowUnder),
    db.from("finder_results").select("id", { count: "exact", head: true }).gte("created_at", since.toISOString()),
    db.from("returns").select("id", { count: "exact", head: true }).in("status", ["requested", "approved", "received"]),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const orders = paidRange.data ?? [];
  const byDay = new Map<string, { total: number; orders: number }>();
  for (let i = 0; i < rangeDays; i++) {
    byDay.set(lagosDayKey(new Date(since.getTime() + i * 86400_000 + 3600_000).toISOString()), { total: 0, orders: 0 });
  }
  for (const o of orders) {
    const k = lagosDayKey(o.paid_at!);
    const d = byDay.get(k);
    if (d) { d.total += o.total_ngn; d.orders += 1; }
  }
  const todayKey = lagosDayKey(new Date().toISOString());
  const today = byDay.get(todayKey) ?? { total: 0, orders: 0 };

  // Top products by units over the range (free samples left out).
  const ids = orders.map((o) => o.id);
  const top = new Map<string, { qty: number; revenue: number }>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await db.from("order_lines").select("name, qty, line_total_ngn, is_free_sample").in("order_id", ids.slice(i, i + 200));
    for (const l of data ?? []) {
      if (l.is_free_sample) continue;
      const t = top.get(l.name) ?? { qty: 0, revenue: 0 };
      t.qty += l.qty; t.revenue += l.line_total_ngn;
      top.set(l.name, t);
    }
  }

  // Low stock: only published, non-sample variants that are actually sold, against their own reorder point.
  const lowIds = (avail.data ?? []).map((a) => a.variant_id!).filter(Boolean);
  let lowStock: Overview["lowStock"] = [];
  if (lowIds.length) {
    const { data } = await db
      .from("variants")
      .select("id, sku, size_ml, reorder_point, is_sample, status, products!inner(name, display_name, status, brands(name))")
      .in("id", lowIds)
      .eq("status", "published")
      .eq("products.status", "published");
    const av = new Map((avail.data ?? []).map((a) => [a.variant_id, a.available ?? 0]));
    lowStock = (data ?? [])
      .filter((v) => !v.is_sample)
      .map((v) => ({
        variantId: v.id,
        sku: v.sku,
        name: `${productLabel(v.products as unknown as ProductName)}${v.size_ml ? `, ${v.size_ml} ml` : ""}`,
        available: av.get(v.id) ?? 0,
        reorder: v.reorder_point,
      }))
      .sort((a, b) => a.available - b.available);
  }

  const c = counts.data ?? [];
  return {
    today: { sales: today.total, orders: today.orders },
    toPack: c.filter((o) => o.status === "paid").length,
    toSend: c.filter((o) => o.status === "packed").length,
    awaiting: c.filter((o) => o.status === "awaiting_payment").length,
    openReturns: returns.count ?? 0,
    pendingReviews: reviews.count ?? 0,
    lowStock,
    daily: [...byDay].map(([day, v]) => ({ day, ...v })),
    top: [...top].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 8),
    finder: { results: finder.count ?? 0, days: rangeDays },
    range: rangeDays,
  };
}
