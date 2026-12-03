import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";

export const PRODUCT_PAGE = 40;

/** Callers must have checked the staff role first. */
export async function listProducts({ q, shelf, status, stock, page }: { q: string; shelf: string; status: string; stock: string; page: number }) {
  let query = supabaseAdmin
    .from("products")
    .select("id, slug, name, display_name, shelf, type, status, from_price_ngn, brand_slug, brands(name), product_images(url, sort), variants(id, sku, size_ml, price_ngn, sale_price_ngn, is_sample, status)", { count: "exact" });
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`name.ilike.%${term}%,display_name.ilike.%${term}%,slug.ilike.%${term}%,brand_slug.ilike.%${term}%`);
  if (shelf === "own" || shelf === "designer") query = query.eq("shelf", shelf);
  if (["draft", "published", "archived"].includes(status)) query = query.eq("status", status as "draft");

  // Stock filter works on availability, so ids are found first.
  if (stock === "low" || stock === "sold_out") {
    const { data: av } = await supabaseAdmin.from("variant_availability").select("product_id, stock_status").eq("stock_status", stock === "low" ? "low_stock" : "sold_out");
    const ids = [...new Set((av ?? []).map((a) => a.product_id!).filter(Boolean))];
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  const from = (page - 1) * PRODUCT_PAGE;
  const { data, count } = await query.order("shelf").order("brand_slug").order("name").range(from, from + PRODUCT_PAGE - 1);

  const variantIds = (data ?? []).flatMap((p) => (p.variants ?? []).map((v) => v.id));
  const avail = new Map<string, number>();
  for (let i = 0; i < variantIds.length; i += 300) {
    const { data: av } = await supabaseAdmin.from("variant_availability").select("variant_id, available").in("variant_id", variantIds.slice(i, i + 300));
    for (const a of av ?? []) avail.set(a.variant_id!, a.available ?? 0);
  }
  const rows = (data ?? []).map((p) => {
    const variants = (p.variants ?? []).filter((v) => !v.is_sample);
    return {
      id: p.id,
      slug: p.slug,
      name: p.display_name ?? p.name,
      brand: (p.brands as unknown as { name: string } | null)?.name ?? p.brand_slug,
      shelf: p.shelf,
      type: p.type,
      status: p.status,
      fromPrice: p.from_price_ngn,
      image: [...(p.product_images ?? [])].sort((a, b) => a.sort - b.sort)[0]?.url ?? null,
      sizes: variants.map((v) => ({ id: v.id, size: v.size_ml, price: v.price_ngn, sale: v.sale_price_ngn, available: avail.get(v.id) ?? 0 })),
    };
  });
  return { rows, total: count ?? 0 };
}

export async function getProductForEdit(id: string) {
  const { data } = await supabaseAdmin
    .from("products")
    .select("*, product_images(id, url, alt, credit, sort, is_primary), variants(id, sku, label, size_ml, price_ngn, sale_price_ngn, sale_starts_at, sale_ends_at, cost_ngn, reorder_point, is_sample, status, sort, barcode)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const vids = (data.variants ?? []).map((v) => v.id);
  const { data: av } = vids.length ? await supabaseAdmin.from("variant_availability").select("variant_id, on_hand, reserved, available").in("variant_id", vids) : { data: [] };
  const { data: prices } = vids.length
    ? await supabaseAdmin.from("price_changes").select("variant_id, old_price_ngn, new_price_ngn, old_sale_price_ngn, new_sale_price_ngn, reason, created_at").in("variant_id", vids).order("created_at", { ascending: false }).limit(10)
    : { data: [] };
  return {
    ...data,
    images: [...(data.product_images ?? [])].sort((a, b) => a.sort - b.sort),
    variants: [...(data.variants ?? [])].sort((a, b) => a.sort - b.sort || (a.size_ml ?? 0) - (b.size_ml ?? 0)),
    stock: new Map((av ?? []).map((a) => [a.variant_id!, a])),
    priceLog: prices ?? [],
  };
}
export type EditableProduct = NonNullable<Awaited<ReturnType<typeof getProductForEdit>>>;

export async function getProductOptions() {
  const [families, brands] = await Promise.all([
    supabaseAdmin.from("families").select("id, name").order("sort"),
    supabaseAdmin.from("brands").select("slug, name, default_shelf").order("name"),
  ]);
  return { families: families.data ?? [], brands: brands.data ?? [] };
}
