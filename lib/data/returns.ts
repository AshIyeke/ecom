import "server-only";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

export type ReturnStatus = Database["public"]["Enums"]["return_status"];

export type ReturnView = {
  id: string;
  number: string;
  orderNumber: string;
  paymentMethod: string | null;
  status: ReturnStatus;
  kind: string;
  reason: string;
  detail: string | null;
  condition: string;
  method: "atelier" | "rider_pickup";
  methodFee: number;
  refundTo: string;
  refund: number | null;
  dropOffBy: string | null;
  pickupAt: string | null;
  decisionNote: string | null;
  requestedAt: string;
  lines: { name: string; sizeMl: number | null; qty: number; value: number; productSlug: string | null }[];
  events: { to: ReturnStatus; note: string | null; at: string }[];
  photos: string[]; // short-lived signed URLs
};

const SELECT = `id, number, status, kind, reason, reason_detail, condition, method, method_fee_ngn, refund_to, refund_ngn,
  drop_off_by, pickup_at, decision_note, requested_at,
  orders ( number, payment_method ),
  return_lines ( qty, order_lines ( name, size_ml, qty, line_total_ngn, product_slug ) ),
  return_events ( to_status, note, created_at ),
  return_photos ( storage_path )`;

type Row = {
  id: string; number: string; status: ReturnStatus; kind: string; reason: string; reason_detail: string | null; condition: string;
  method: string; method_fee_ngn: number; refund_to: string; refund_ngn: number | null; drop_off_by: string | null; pickup_at: string | null;
  decision_note: string | null; requested_at: string; orders: { number: string; payment_method: string | null } | null;
  return_lines: { qty: number; order_lines: { name: string; size_ml: number | null; qty: number; line_total_ngn: number; product_slug: string | null } | null }[];
  return_events: { to_status: ReturnStatus; note: string | null; created_at: string }[];
  return_photos: { storage_path: string }[];
};

function view(r: Row, photos: string[] = []): ReturnView {
  return {
    id: r.id,
    number: r.number,
    orderNumber: r.orders?.number ?? "",
    paymentMethod: r.orders?.payment_method ?? null,
    status: r.status,
    kind: r.kind,
    reason: r.reason,
    detail: r.reason_detail,
    condition: r.condition,
    method: r.method as ReturnView["method"],
    methodFee: r.method_fee_ngn,
    refundTo: r.refund_to,
    refund: r.refund_ngn,
    dropOffBy: r.drop_off_by,
    pickupAt: r.pickup_at,
    decisionNote: r.decision_note,
    requestedAt: r.requested_at,
    lines: r.return_lines.map((l) => {
      const ol = l.order_lines;
      return {
        name: ol?.name ?? "Item",
        sizeMl: ol?.size_ml == null ? null : Number(ol.size_ml),
        qty: l.qty,
        value: ol && ol.qty ? Math.round((ol.line_total_ngn * l.qty) / ol.qty) : 0,
        productSlug: ol?.product_slug ?? null,
      };
    }),
    events: [...r.return_events].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => ({ to: e.to_status, note: e.note, at: e.created_at })),
    photos,
  };
}

/** The signed-in shopper's returns (RLS: own rows only). */
export async function getMyReturns(): Promise<ReturnView[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("returns").select(SELECT).order("requested_at", { ascending: false });
  return ((data ?? []) as unknown as Row[]).map((r) => view(r));
}

export async function getMyReturn(number: string): Promise<ReturnView | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("returns").select(SELECT).eq("number", number.toUpperCase()).maybeSingle();
  if (!data) return null;
  const r = data as unknown as Row;
  // Photos live in a private bucket: sign them for a few minutes (RLS already proved ownership).
  const photos: string[] = [];
  for (const p of r.return_photos) {
    const { data: s } = await supabaseAdmin.storage.from("return-photos").createSignedUrl(p.storage_path, 600);
    if (s?.signedUrl) photos.push(s.signedUrl);
  }
  return view(r, photos);
}

/** Open return for an order, if any (for the order page). */
export async function getOpenReturnFor(orderId: string): Promise<{ number: string; status: ReturnStatus } | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("returns").select("number, status").eq("order_id", orderId).order("requested_at", { ascending: false }).limit(1);
  return data?.[0] ?? null;
}
