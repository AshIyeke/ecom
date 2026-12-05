import "server-only";

import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";
import { getCatalogue, type ProductView, type VariantView } from "@/lib/data/catalogue";

export type BundleItem = { role: "mist" | "perfume" | "vial" | "item" | "alternate_mist"; product: ProductView; variant: VariantView };

export type BundleView = {
  id: string;
  slug: string;
  kind: "layering" | "layering_pick" | "discovery_fixed" | "discovery_pick" | "gift_box";
  name: string;
  description: string | null;
  discountPct: number | null;
  fixedPrice: number | null;
  vials: number | null;
  vialMl: number | null;
  creditNgn: number | null;
  creditDays: number | null;
  contentsNote: string | null;
  imageUrl: string | null;
  draftPrice: boolean;
  items: BundleItem[];
  /** Same sum quote_cart makes, for showing before it's in the bag. */
  price: number | null;
  listPrice: number | null;
  soldOut: boolean;
};

const loadBundles = unstable_cache(
  async () => {
    const { data, error } = await supabasePublic
      .from("bundles")
      .select("id, slug, kind, name, description, discount_pct, fixed_price_ngn, vials, vial_ml, credit_ngn, credit_days, contents_note, image_url, price_status, sort, bundle_items ( variant_id, role, sort )")
      .eq("status", "published")
      .order("sort");
    if (error) throw new Error(`bundles: ${error.message}`);
    return data ?? [];
  },
  ["bundles"],
  { revalidate: 60, tags: ["catalogue"] },
);

export async function getBundles(kind?: BundleView["kind"]): Promise<BundleView[]> {
  const [rows, products] = await Promise.all([loadBundles(), getCatalogue()]);
  const byVariant = new Map<string, { product: ProductView; variant: VariantView }>();
  for (const p of products) for (const v of p.variants) byVariant.set(v.id, { product: p, variant: v });

  return rows
    .filter((b) => !kind || b.kind === kind)
    .map((b) => {
      const items = [...b.bundle_items]
        .sort((x, y) => x.sort - y.sort)
        .map((i) => {
          const hit = byVariant.get(i.variant_id);
          return hit ? { role: i.role as BundleItem["role"], ...hit } : null;
        })
        .filter((x): x is BundleItem => !!x);
      const main = items.filter((i) => i.role !== "alternate_mist");
      const list = main.reduce((n, i) => n + i.variant.price, 0);
      const price =
        b.fixed_price_ngn != null ? b.fixed_price_ngn : b.discount_pct != null ? Math.round(list * (1 - Number(b.discount_pct) / 100)) : main.length ? list : null;
      return {
        id: b.id,
        slug: b.slug,
        kind: b.kind as BundleView["kind"],
        name: b.name,
        description: b.description,
        discountPct: b.discount_pct != null ? Number(b.discount_pct) : null,
        fixedPrice: b.fixed_price_ngn,
        vials: b.vials,
        vialMl: b.vial_ml != null ? Number(b.vial_ml) : null,
        creditNgn: b.credit_ngn,
        creditDays: b.credit_days,
        contentsNote: b.contents_note,
        imageUrl: b.image_url,
        draftPrice: !!b.price_status,
        items,
        price,
        listPrice: main.length ? Math.max(list, price ?? 0) : null,
        soldOut: main.some((i) => i.variant.stock === "sold_out"),
      };
    });
}

export async function getBundle(slug: string): Promise<BundleView | null> {
  return (await getBundles()).find((b) => b.slug === slug) ?? null;
}
