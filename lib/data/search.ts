import "server-only";

import { supabasePublic } from "@/lib/supabase/public";
import { getBrands, getCatalogue, getFamilies, type ProductView } from "./catalogue";

export type SearchResults = {
  q: string;
  products: ProductView[];
  brands: { slug: string; name: string }[];
  families: { id: string; name: string; gem: string }[];
};

/** Typo-tolerant product search (pg_trgm via search_products) plus brand and family matches. */
export async function searchCatalogue(raw: string, limit = 48): Promise<SearchResults> {
  const q = raw.trim().slice(0, 80);
  if (q.length < 2) return { q, products: [], brands: [], families: [] };

  const [{ data, error }, catalogue, brands, families] = await Promise.all([
    supabasePublic.rpc("search_products", { q, lim: limit }),
    getCatalogue(),
    getBrands(),
    getFamilies(),
  ]);
  if (error) throw new Error(`search: ${error.message}`);

  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const products = (data ?? []).flatMap((r) => {
    const p = byId.get(r.product_id);
    return p ? [p] : [];
  });
  const lc = q.toLowerCase();
  return {
    q,
    products,
    brands: brands.filter((b) => b.name.toLowerCase().includes(lc)).map((b) => ({ slug: b.slug, name: b.name })),
    families: families.filter((f) => f.name.toLowerCase().includes(lc) || f.key_notes?.some((n: string) => n.toLowerCase().includes(lc))),
  };
}
