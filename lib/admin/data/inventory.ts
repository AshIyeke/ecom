import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { productLabel } from "@/lib/admin/data/overview";

export const INV_PAGE = 50;

type P = { name: string; display_name: string | null; status: string; shelf: string; brands: { name: string } | null };

/** Stock by size and location. Callers must have checked the staff role. */
export async function listStock({ q, filter, page }: { q: string; filter: string; page: number }) {
  const { data: locations } = await supabaseAdmin.from("locations").select("id, name").order("sort");
  let ids: string[] | null = null;
  if (filter === "low" || filter === "sold_out") {
    const { data } = await supabaseAdmin.from("variant_availability").select("variant_id").eq("stock_status", filter === "low" ? "low_stock" : "sold_out");
    ids = (data ?? []).map((d) => d.variant_id!);
  }
  let query = supabaseAdmin
    .from("variants")
    .select("id, sku, size_ml, is_sample, reorder_point, status, products!inner(name, display_name, status, shelf, brands(name))", { count: "exact" })
    .neq("status", "archived")
    .neq("products.status", "archived");
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) {
    const byName = await variantIdsForName(term);
    query = query.or([`sku.ilike.%${term}%`, ...(byName.length ? [`id.in.(${byName.join(",")})`] : [])].join(","));
  }
  if (ids) query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const from = (page - 1) * INV_PAGE;
  const { data, count } = await query.order("sku").range(from, from + INV_PAGE - 1);
  const vids = (data ?? []).map((v) => v.id);
  const [levels, avail] = vids.length
    ? await Promise.all([
        supabaseAdmin.from("stock_levels").select("variant_id, location_id, on_hand").in("variant_id", vids),
        supabaseAdmin.from("variant_availability").select("variant_id, reserved, available, stock_status").in("variant_id", vids),
      ])
    : [{ data: [] }, { data: [] }];
  const av = new Map((avail.data ?? []).map((a) => [a.variant_id, a]));
  const rows = (data ?? []).map((v) => ({
    id: v.id,
    sku: v.sku,
    name: `${productLabel(v.products as unknown as P)}${v.size_ml ? `, ${v.size_ml} ml` : ""}${v.is_sample ? " sample" : ""}`,
    reorder: v.reorder_point,
    at: Object.fromEntries((levels.data ?? []).filter((l) => l.variant_id === v.id).map((l) => [l.location_id, l.on_hand])) as Record<string, number>,
    reserved: av.get(v.id)?.reserved ?? 0,
    available: av.get(v.id)?.available ?? 0,
    status: av.get(v.id)?.stock_status ?? "sold_out",
  }));
  return { rows, total: count ?? 0, locations: locations ?? [] };
}

/** Product name search for inventory: finds the sizes of matching products. */
export async function variantIdsForName(term: string): Promise<string[]> {
  const t = term.trim().replace(/[%,()]/g, "");
  if (!t) return [];
  const { data } = await supabaseAdmin.from("products").select("variants(id)").or(`name.ilike.%${t}%,display_name.ilike.%${t}%,brand_slug.ilike.%${t}%`).limit(50);
  return (data ?? []).flatMap((p) => (p.variants ?? []).map((v) => v.id));
}

export async function getVariantStock(id: string) {
  const { data: v } = await supabaseAdmin
    .from("variants")
    .select("id, sku, size_ml, is_sample, reorder_point, product_id, products(name, display_name, status, shelf, brands(name))")
    .eq("id", id)
    .maybeSingle();
  if (!v) return null;
  const [locations, levels, avail, moves] = await Promise.all([
    supabaseAdmin.from("locations").select("id, name").order("sort"),
    supabaseAdmin.from("stock_levels").select("location_id, on_hand").eq("variant_id", id),
    supabaseAdmin.from("variant_availability").select("reserved, available").eq("variant_id", id).maybeSingle(),
    supabaseAdmin.from("stock_movements").select("id, qty, reason, location_id, note, created_at, orders(number)").eq("variant_id", id).order("created_at", { ascending: false }).limit(60),
  ]);
  return {
    id: v.id,
    sku: v.sku,
    productId: v.product_id,
    name: `${productLabel(v.products as unknown as P)}${v.size_ml ? `, ${v.size_ml} ml` : ""}${v.is_sample ? " sample" : ""}`,
    reorder: v.reorder_point,
    locations: locations.data ?? [],
    at: Object.fromEntries((levels.data ?? []).map((l) => [l.location_id, l.on_hand])) as Record<string, number>,
    reserved: avail.data?.reserved ?? 0,
    available: avail.data?.available ?? 0,
    moves: moves.data ?? [],
  };
}
