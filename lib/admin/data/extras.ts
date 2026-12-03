import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { productLabel } from "@/lib/admin/data/overview";

type P = { name: string; display_name: string | null; status: string; brands: { name: string } | null };

export const REVIEW_TABS = [
  ["pending", "To moderate"],
  ["published", "Published"],
  ["hidden", "Hidden"],
] as const;

/** Reviews for moderation. Callers must have checked the staff role. */
export async function listReviews(tab: string) {
  const status = (REVIEW_TABS.find(([k]) => k === tab)?.[0] ?? "pending") as "pending";
  const [{ data }, counts] = await Promise.all([
    supabaseAdmin
      .from("reviews")
      .select("id, stars, title, body, author_name, longevity, projection, season, verified, featured, staff_reply, status, created_at, product_id, products(slug, name, display_name, status, brands(name))")
      .eq("status", status)
      .order("created_at", { ascending: status === "pending" })
      .limit(100),
    Promise.all(REVIEW_TABS.map(([k]) => supabaseAdmin.from("reviews").select("id", { count: "exact", head: true }).eq("status", k as "pending"))),
  ]);
  return {
    rows: (data ?? []).map((r) => ({ ...r, product: productLabel(r.products as unknown as P), slug: (r.products as unknown as { slug: string } | null)?.slug })),
    counts: Object.fromEntries(REVIEW_TABS.map(([k], i) => [k, counts[i].count ?? 0])) as Record<string, number>,
  };
}

export const CODE_TYPE_LABEL: Record<string, string> = {
  percent: "% off",
  fixed: "₦ off",
  free_delivery: "Free delivery",
  first_order: "First order",
  store_credit: "Store credit",
  discovery_credit: "Discovery credit",
  referral: "Referral",
};

export async function listDiscounts(kind: string) {
  let q = supabaseAdmin.from("discount_codes").select("id, code, type, value, active, uses, max_uses, starts_at, ends_at, min_order_ngn, note, email, created_at");
  if (kind === "credit") q = q.in("type", ["store_credit", "discovery_credit"]);
  else q = q.not("type", "in", "(store_credit,discovery_credit)");
  const { data } = await q.order("created_at", { ascending: false }).limit(200);
  return data ?? [];
}

export async function getDiscount(id: string) {
  const { data } = await supabaseAdmin.from("discount_codes").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const { data: used } = await supabaseAdmin
    .from("discount_redemptions")
    .select("amount_ngn, email, created_at, orders(number)")
    .eq("code_id", id)
    .order("created_at", { ascending: false })
    .limit(50);
  return { ...data, redemptions: used ?? [] };
}

export const CUSTOMER_PAGE = 50;

export async function listCustomers({ q, page }: { q: string; page: number }) {
  const { data: staffRows } = await supabaseAdmin.from("user_roles").select("user_id, roles!inner(role_name)").in("roles.role_name", ["owner", "manager", "fulfilment", "admin"]);
  const staffIds = (staffRows ?? []).map((r) => r.user_id);
  let query = supabaseAdmin
    .from("profiles")
    .select("id, customer_number, first_name, last_name, full_name, email, phone, created_at, marketing_consent", { count: "exact" })
    .is("deleted_at", null);
  if (staffIds.length) query = query.not("id", "in", `(${staffIds.join(",")})`);
  const t = q.trim().replace(/[%,()]/g, "");
  if (t) query = query.or(`email.ilike.%${t}%,first_name.ilike.%${t}%,last_name.ilike.%${t}%,full_name.ilike.%${t}%,phone.ilike.%${t}%,customer_number.ilike.%${t}%`);
  const from = (page - 1) * CUSTOMER_PAGE;
  const { data, count } = await query.order("created_at", { ascending: false }).range(from, from + CUSTOMER_PAGE - 1);
  const ids = (data ?? []).map((p) => p.id);
  const { data: orders } = ids.length
    ? await supabaseAdmin.from("orders").select("user_id, total_ngn, status, placed_at").in("user_id", ids).not("status", "in", "(awaiting_payment,cancelled)")
    : { data: [] };
  const agg = new Map<string, { n: number; spent: number; last: string | null }>();
  for (const o of orders ?? []) {
    const a = agg.get(o.user_id!) ?? { n: 0, spent: 0, last: null };
    a.n += 1;
    a.spent += o.status === "refunded" ? 0 : o.total_ngn;
    if (!a.last || (o.placed_at && o.placed_at > a.last)) a.last = o.placed_at;
    agg.set(o.user_id!, a);
  }
  return {
    rows: (data ?? []).map((p) => ({ ...p, name: [p.first_name, p.last_name].filter(Boolean).join(" ") || p.full_name || "—", ...(agg.get(p.id) ?? { n: 0, spent: 0, last: null }) })),
    total: count ?? 0,
  };
}

export async function getCustomer(id: string) {
  const { data: p } = await supabaseAdmin.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!p) return null;
  const [addresses, orders, returns, consent, saved, alerts, reviews] = await Promise.all([
    supabaseAdmin.from("addresses").select("*").eq("user_id", id).order("is_default", { ascending: false }),
    supabaseAdmin.from("orders").select("number, status, total_ngn, placed_at, delivery_method").eq("user_id", id).order("placed_at", { ascending: false }).limit(50),
    supabaseAdmin.from("returns").select("number, status, refund_ngn, requested_at").eq("user_id", id).order("requested_at", { ascending: false }),
    supabaseAdmin.from("consent_log").select("channel, purpose, granted, source, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(20),
    supabaseAdmin.from("wishlist_items").select("product_id", { count: "exact", head: true }).eq("user_id", id),
    supabaseAdmin.from("stock_alerts").select("id", { count: "exact", head: true }).eq("user_id", id).eq("status", "pending"),
    supabaseAdmin.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", id),
  ]);
  const paid = (orders.data ?? []).filter((o) => !["awaiting_payment", "cancelled", "refunded"].includes(o.status));
  return {
    ...p,
    name: [p.first_name, p.last_name].filter(Boolean).join(" ") || p.full_name || p.email || "Customer",
    addresses: addresses.data ?? [],
    orders: orders.data ?? [],
    returns: returns.data ?? [],
    consent: consent.data ?? [],
    spent: paid.reduce((s, o) => s + o.total_ngn, 0),
    paidCount: paid.length,
    savedCount: saved.count ?? 0,
    alertCount: alerts.count ?? 0,
    reviewCount: reviews.count ?? 0,
  };
}
