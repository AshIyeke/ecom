import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

export type ReturnStatus = Database["public"]["Enums"]["return_status"];

export const RETURN_TABS: { key: string; label: string; statuses: ReturnStatus[] | null }[] = [
  { key: "new", label: "To decide", statuses: ["requested"] },
  { key: "coming", label: "On the way back", statuses: ["approved"] },
  { key: "received", label: "To refund", statuses: ["received"] },
  { key: "done", label: "Closed", statuses: ["refunded", "declined", "written_off"] },
  { key: "all", label: "All", statuses: null },
];

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  requested: "To decide",
  approved: "Approved",
  declined: "Declined",
  received: "Received",
  refunded: "Refunded",
  written_off: "Closed, no refund",
};

/** Callers must have checked the staff role first. */
export async function listReturns(tab: string) {
  const t = RETURN_TABS.find((x) => x.key === tab) ?? RETURN_TABS[0];
  let q = supabaseAdmin
    .from("returns")
    .select("id, number, status, kind, method, refund_ngn, requested_at, drop_off_by, pickup_at, orders(number, first_name, last_name, email), return_lines(qty)");
  if (t.statuses) q = q.in("status", t.statuses);
  const { data } = await q.order("requested_at", { ascending: t.key !== "done" && t.key !== "all" }).limit(200);
  const { data: all } = await supabaseAdmin.from("returns").select("status").in("status", ["requested", "approved", "received"]);
  const counts: Record<string, number> = {
    new: (all ?? []).filter((r) => r.status === "requested").length,
    coming: (all ?? []).filter((r) => r.status === "approved").length,
    received: (all ?? []).filter((r) => r.status === "received").length,
  };
  return { rows: data ?? [], tab: t.key, counts };
}

export async function getAdminReturn(number: string) {
  const { data: r } = await supabaseAdmin
    .from("returns")
    .select(`id, number, status, kind, reason, reason_detail, condition, method, method_fee_ngn, refund_to, refund_ngn, drop_off_by, pickup_at,
      decision_note, requested_at, approved_at, received_at, refunded_at, received_check, outcome, email,
      orders(id, number, first_name, last_name, email, phone, total_ngn, delivered_at, delivery_fee_ngn, payment_method),
      return_lines(id, qty, order_lines(id, name, size_ml, sku, variant_id, unit_price_ngn, is_free_sample)),
      return_events(from_status, to_status, note, created_at),
      return_photos(storage_path)`)
    .eq("number", number.toUpperCase())
    .maybeSingle();
  if (!r) return null;
  const photos: string[] = [];
  for (const p of r.return_photos ?? []) {
    const { data: s } = await supabaseAdmin.storage.from("return-photos").createSignedUrl(p.storage_path, 600);
    if (s?.signedUrl) photos.push(s.signedUrl);
  }
  const { data: refunds } = await supabaseAdmin.from("refunds").select("amount_ngn, destination, status, store_credit_code, created_at").eq("return_id", r.id);
  return { ...r, photos, refunds: refunds ?? [], events: [...(r.return_events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)) };
}
export type AdminReturn = NonNullable<Awaited<ReturnType<typeof getAdminReturn>>>;
