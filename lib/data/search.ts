import "server-only";

import { supabasePublic } from "@/lib/supabase/public";
import { noteGem } from "@/lib/note-photos";
import { getBrands, getCatalogue, getFamilies, type ProductView } from "./catalogue";

export type SearchResults = {
  q: string;
  products: ProductView[];
  brands: { slug: string; name: string }[];
  families: { id: string; name: string; gem: string }[];
  /** Key notes that contain the query, eg "oud", "Assam agarwood". */
  notes: { name: string; gem: string }[];
  /** "Also try": notes the matching perfumes share most, then a matching brand. */
  related: string[];
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Typo-tolerant product search (pg_trgm via search_products) plus brand, family and note matches. */
export async function searchCatalogue(raw: string, limit = 48): Promise<SearchResults> {
  const q = raw.trim().slice(0, 80);
  if (q.length < 2) return { q, products: [], brands: [], families: [], notes: [], related: [] };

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

  const noteMap = new Map<string, { name: string; gem: string; n: number }>();
  for (const p of catalogue) {
    for (const n of p.keyNotes) {
      if (!n.toLowerCase().includes(lc)) continue;
      const k = n.toLowerCase();
      const cur = noteMap.get(k) ?? { name: cap(n), gem: noteGem(n, p.family?.gem), n: 0 };
      cur.n++;
      noteMap.set(k, cur);
    }
  }
  const notes = [...noteMap.values()].sort((a, b) => Number(b.name.toLowerCase() === lc) - Number(a.name.toLowerCase() === lc) || b.n - a.n).slice(0, 4);

  const matchedBrands = brands.filter((b) => !b.is_own && b.name.toLowerCase().includes(lc)).map((b) => ({ slug: b.slug, name: b.name }));
  const shared = new Map<string, number>();
  for (const p of products.slice(0, 24)) {
    for (const n of p.keyNotes) {
      const k = n.toLowerCase();
      if (k.includes(lc) || lc.includes(k)) continue;
      shared.set(k, (shared.get(k) ?? 0) + 1);
    }
  }
  const related = [
    ...[...shared.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k),
    ...[...new Set(products.filter((p) => p.shelf === "designer").map((p) => p.brandName))].filter((b) => b.toLowerCase() !== lc).slice(0, 1),
  ];

  return {
    q,
    products,
    brands: matchedBrands,
    families: families.filter((f) => f.name.toLowerCase().includes(lc) || f.key_notes?.some((n: string) => n.toLowerCase().includes(lc))),
    notes,
    related,
  };
}
