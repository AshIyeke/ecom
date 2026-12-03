import "server-only";

import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";

export type StockStatus = "in_stock" | "low_stock" | "sold_out";

export type VariantView = {
  id: string;
  sku: string;
  sizeMl: number | null;
  label: string | null;
  price: number;          // current price (sale applied)
  listPrice: number;      // shelf price
  onSale: boolean;
  isSample: boolean;
  available: number;
  stock: StockStatus;
};

export type ProductView = {
  id: string;
  slug: string;
  shelf: "own" | "designer";
  type: "perfume" | "body_mist" | "hair_mist" | "sample" | "set" | "gift_box";
  brandSlug: string;
  brandName: string;
  name: string;
  number: string | null;
  displayName: string;
  collection: string | null;
  concentration: string | null;
  family: { id: string; name: string; gem: string } | null;
  keyNotes: string[];
  madeFor: "everyone" | "women" | "men";
  occasions: string[];
  intensity: number | null;
  image: { url: string; alt: string | null; credit: string | null } | null;
  fromPrice: number | null;
  ratingAvg: number | null;
  ratingCount: number;
  isBestseller: boolean;
  bestsellerRank: number | null;
  isNew: boolean;
  publishedAt: string | null;
  harvestId: string | null;
  variants: VariantView[];   // samples last
  stock: StockStatus;        // best of its full-size variants
};

const PRODUCT_SELECT = `
  id, slug, shelf, type, brand_slug, name, number, display_name, collection, concentration,
  family_id, key_notes, made_for, occasions, intensity, from_price_ngn, rating_avg, rating_count,
  is_bestseller, bestseller_rank, is_new, published_at, harvest_id,
  brands ( name ),
  families ( id, name, gem ),
  product_images ( url, alt, credit, sort, is_primary ),
  variants ( id, sku, size_ml, label, price_ngn, sale_price_ngn, sale_starts_at, sale_ends_at, is_sample, status, sort )
`;

function currentPrice(v: { price_ngn: number; sale_price_ngn: number | null; sale_starts_at: string | null; sale_ends_at: string | null }) {
  const now = Date.now();
  const onSale =
    v.sale_price_ngn !== null &&
    (!v.sale_starts_at || Date.parse(v.sale_starts_at) <= now) &&
    (!v.sale_ends_at || Date.parse(v.sale_ends_at) > now);
  return { price: onSale ? (v.sale_price_ngn as number) : v.price_ngn, onSale };
}

const rank: Record<StockStatus, number> = { in_stock: 2, low_stock: 1, sold_out: 0 };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toView(p: any, availability: Map<string, { available: number; stock: StockStatus }>): ProductView {
  const variants: VariantView[] = (p.variants ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((v: any) => v.status === "published")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((v: any) => {
      const { price, onSale } = currentPrice(v);
      const a = availability.get(v.id) ?? { available: 0, stock: "sold_out" as StockStatus };
      return {
        id: v.id,
        sku: v.sku,
        sizeMl: v.size_ml === null ? null : Number(v.size_ml),
        label: v.label,
        price,
        listPrice: v.price_ngn,
        onSale,
        isSample: v.is_sample,
        available: a.available,
        stock: a.stock,
        _sort: v.sort,
      };
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .sort((a: any, b: any) => Number(a.isSample) - Number(b.isSample) || (a.sizeMl ?? 0) - (b.sizeMl ?? 0))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
    .map(({ _sort, ...v }: any) => v);

  const full = variants.filter((v) => !v.isSample);
  const best = (full.length ? full : variants).reduce<StockStatus>(
    (acc, v) => (rank[v.stock] > rank[acc] ? v.stock : acc),
    "sold_out",
  );
  const images = [...(p.product_images ?? [])].sort(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (a: any, b: any) => Number(b.is_primary) - Number(a.is_primary) || a.sort - b.sort,
  );

  return {
    id: p.id,
    slug: p.slug,
    shelf: p.shelf,
    type: p.type,
    brandSlug: p.brand_slug,
    brandName: p.brands?.name ?? "",
    name: p.name,
    number: p.number,
    displayName: p.display_name ?? p.name,
    collection: p.collection,
    concentration: p.concentration,
    family: p.families ? { id: p.families.id, name: p.families.name, gem: p.families.gem } : null,
    keyNotes: p.key_notes ?? [],
    madeFor: p.made_for,
    occasions: p.occasions ?? [],
    intensity: p.intensity,
    image: images[0] ? { url: images[0].url, alt: images[0].alt, credit: images[0].credit } : null,
    fromPrice: full.length ? Math.min(...full.map((v) => v.price)) : p.from_price_ngn,
    ratingAvg: p.rating_avg === null ? null : Number(p.rating_avg),
    ratingCount: p.rating_count ?? 0,
    isBestseller: p.is_bestseller,
    bestsellerRank: p.bestseller_rank,
    isNew: p.is_new,
    publishedAt: p.published_at,
    harvestId: p.harvest_id,
    variants,
    stock: best,
  };
}

async function loadAvailability(): Promise<Map<string, { available: number; stock: StockStatus }>> {
  const map = new Map<string, { available: number; stock: StockStatus }>();
  // 1000-row pages: the view has one row per variant.
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabasePublic
      .from("variant_availability")
      .select("variant_id, available, stock_status")
      .range(from, from + 999);
    if (error) throw new Error(`availability: ${error.message}`);
    for (const r of data ?? []) {
      if (r.variant_id) map.set(r.variant_id, { available: r.available ?? 0, stock: (r.stock_status ?? "sold_out") as StockStatus });
    }
    if (!data || data.length < 1000) break;
  }
  return map;
}

/** Every published product, with availability. Cached for a minute (tag 'catalogue'). */
export const getCatalogue = unstable_cache(
  async (): Promise<ProductView[]> => {
    const [{ data, error }, availability] = await Promise.all([
      supabasePublic.from("products").select(PRODUCT_SELECT).eq("status", "published").limit(2000),
      loadAvailability(),
    ]);
    if (error) throw new Error(`catalogue: ${error.message}`);
    return (data ?? []).map((p) => toView(p, availability));
  },
  ["catalogue"],
  { revalidate: 60, tags: ["catalogue"] },
);

export async function getProductBySlug(slug: string): Promise<ProductView | null> {
  const all = await getCatalogue();
  return all.find((p) => p.slug === slug) ?? null;
}

// ---------------------------------------------------------------------------
// Filtering (URL-driven, so links can be shared)
// ---------------------------------------------------------------------------
export type SortKey = "featured" | "bestselling" | "newest" | "price-asc" | "price-desc";

export type CatalogueFilters = {
  shelf?: "own" | "designer";
  type?: string[];        // perfume, body_mist, hair_mist
  brand?: string[];
  family?: string[];
  madeFor?: string[];
  band?: string[];        // price band ids
  size?: string[];        // 'under-30', '30-75', '75-plus', 'sample'
  notes?: string[];
  inStock?: boolean;
  q?: string;
  maxPrice?: number;
  sort?: SortKey;
};

export const SIZE_BUCKETS = [
  { id: "sample", label: "Samples", test: (ml: number, s: boolean) => s },
  { id: "under-30", label: "Under 30 ml", test: (ml: number, s: boolean) => !s && ml < 30 },
  { id: "30-75", label: "30 to 75 ml", test: (ml: number, s: boolean) => !s && ml >= 30 && ml <= 75 },
  { id: "75-plus", label: "Over 75 ml", test: (ml: number, s: boolean) => !s && ml > 75 },
] as const;

export function parseFilters(sp: Record<string, string | string[] | undefined>): CatalogueFilters {
  const list = (k: string) => {
    const v = sp[k];
    if (!v) return undefined;
    const arr = (Array.isArray(v) ? v : v.split(",")).map((x) => x.trim()).filter(Boolean);
    return arr.length ? arr : undefined;
  };
  const sort = (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) as SortKey | undefined;
  return {
    type: list("type"),
    brand: list("brand"),
    family: list("family"),
    madeFor: list("for"),
    band: list("price"),
    size: list("size"),
    notes: list("notes"),
    inStock: sp.instock === "1",
    q: typeof sp.q === "string" ? sp.q : undefined,
    sort: sort && ["featured", "bestselling", "newest", "price-asc", "price-desc"].includes(sort) ? sort : undefined,
  };
}

export function applyFilters(
  products: ProductView[],
  f: CatalogueFilters,
  bands: { id: string; min?: number; max?: number }[],
): ProductView[] {
  let out = products.filter((p) => {
    if (f.shelf && p.shelf !== f.shelf) return false;
    if (f.type && !f.type.includes(p.type)) return false;
    if (f.brand && !f.brand.includes(p.brandSlug)) return false;
    if (f.family && !(p.family && f.family.includes(p.family.id))) return false;
    if (f.madeFor && !f.madeFor.includes(p.madeFor)) return false;
    if (f.maxPrice !== undefined && (p.fromPrice ?? Infinity) > f.maxPrice) return false;
    if (f.band) {
      const ok = f.band.some((id) => {
        const b = bands.find((x) => x.id === id);
        if (!b || p.fromPrice === null) return false;
        return (b.min === undefined || p.fromPrice >= b.min) && (b.max === undefined || p.fromPrice <= b.max);
      });
      if (!ok) return false;
    }
    if (f.size) {
      const ok = p.variants.some((v) =>
        f.size!.some((id) => SIZE_BUCKETS.find((b) => b.id === id)?.test(v.sizeMl ?? 0, v.isSample)),
      );
      if (!ok) return false;
    }
    if (f.notes) {
      const notes = p.keyNotes.map((n) => n.toLowerCase());
      if (!f.notes.some((n) => notes.some((x) => x.includes(n.toLowerCase())))) return false;
    }
    if (f.inStock && p.stock === "sold_out") return false;
    return true;
  });

  const byPrice = (a: ProductView, b: ProductView) => (a.fromPrice ?? 0) - (b.fromPrice ?? 0);
  switch (f.sort) {
    case "price-asc":
      out = out.sort(byPrice);
      break;
    case "price-desc":
      out = out.sort((a, b) => byPrice(b, a));
      break;
    case "newest":
      out = out.sort((a, b) => Number(b.isNew) - Number(a.isNew) || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
      break;
    case "bestselling":
      out = out.sort((a, b) => (a.bestsellerRank ?? 999) - (b.bestsellerRank ?? 999) || b.ratingCount - a.ratingCount);
      break;
    default:
      // Featured: our own line first, then bestsellers, sold out last.
      out = out.sort(
        (a, b) =>
          Number(a.stock === "sold_out") - Number(b.stock === "sold_out") ||
          Number(b.shelf === "own") - Number(a.shelf === "own") ||
          (a.bestsellerRank ?? 999) - (b.bestsellerRank ?? 999) ||
          a.brandName.localeCompare(b.brandName) ||
          a.name.localeCompare(b.name),
      );
  }
  return out;
}

/** Facet counts for the filter bar, from the products currently in scope. */
export function facets(products: ProductView[]) {
  const count = (key: (p: ProductView) => string | undefined) => {
    const m = new Map<string, number>();
    for (const p of products) {
      const k = key(p);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  };
  return {
    brands: count((p) => p.brandSlug),
    families: count((p) => p.family?.id),
    types: count((p) => p.type),
    madeFor: count((p) => p.madeFor),
  };
}

export async function getBrands() {
  const { data, error } = await supabasePublic
    .from("brands")
    .select("slug, name, country, founded, founded_note, intro, is_own, image_url")
    .eq("status", "published")
    .order("name");
  if (error) throw new Error(`brands: ${error.message}`);
  return data ?? [];
}

export async function getFamilies() {
  const { data, error } = await supabasePublic.from("families").select("id, name, gem, story, key_notes, sort").order("sort");
  if (error) throw new Error(`families: ${error.message}`);
  return data ?? [];
}

export const getHarvests = unstable_cache(
  async () => {
    const { data, error } = await supabasePublic
      .from("harvests")
      .select("id, batch, region, country, harvest_year, rested_years, bottles, status")
      .order("harvest_year", { ascending: false });
    if (error) throw new Error(`harvests: ${error.message}`);
    return data ?? [];
  },
  ["harvests"],
  { revalidate: 300, tags: ["catalogue"] },
);
