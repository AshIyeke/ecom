import "server-only";

import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";
import { getCatalogue, type ProductView } from "./catalogue";

export type ProductDetail = ProductView & {
  notes: { top?: string[]; heart?: string[]; base?: string[] };
  story: string | null;
  hook: string | null;
  heatNote: string | null;
  layeringTip: string | null;
  nose: string | null;
  seasons: string[];
  ingredients: string | null;
  allergens: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sourcingOnRequest: boolean;
  images: { url: string; alt: string | null; credit: string | null }[];
  harvest: {
    id: string;
    batch: string | null;
    region: string;
    country: string;
    harvestYear: number | null;
    restedYears: number | null;
    bottles: number | null;
    grower: string | null;
  } | null;
  brandIntro: string | null;
  officialUrl: string | null;
  layersWith: { product: ProductView; note: string | null }[];
  reviews: {
    id: string;
    author: string | null;
    verified: boolean;
    stars: number;
    longevity: string | null;
    projection: string | null;
    season: string | null;
    title: string | null;
    body: string | null;
    staffReply: string | null;
    createdAt: string;
  }[];
};

const loadDetail = unstable_cache(
  async (slug: string) => {
    const { data, error } = await supabasePublic
      .from("products")
      .select(
        `id, notes, story, hook, heat_note, layering_tip, nose, seasons, ingredients, allergens, seo_title, seo_description, sourcing_on_request, official_url,
         product_images ( url, alt, credit, sort, is_primary ),
         harvests ( id, batch, region, country, harvest_year, rested_years, bottles, grower ),
         brands ( intro ),
         layering_pairs!layering_pairs_product_id_fkey ( pairs_with, note, sort ),
         reviews ( id, author_name, verified, stars, longevity, projection, season, title, body, staff_reply, created_at, status )`,
      )
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw new Error(`product ${slug}: ${error.message}`);
    return data;
  },
  ["product-detail"],
  { revalidate: 60, tags: ["catalogue"] },
);

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  const [catalogue, d] = await Promise.all([getCatalogue(), loadDetail(slug)]);
  const base = catalogue.find((p) => p.slug === slug);
  if (!base || !d) return null;

  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const images = [...(d.product_images ?? [])]
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort - b.sort)
    .map(({ url, alt, credit }) => ({ url, alt, credit }));
  const h = d.harvests;
  const reviews = (d.reviews ?? [])
    .filter((r) => r.status === "published")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => ({
      id: r.id,
      author: r.author_name,
      verified: r.verified,
      stars: r.stars,
      longevity: r.longevity,
      projection: r.projection,
      season: r.season,
      title: r.title,
      body: r.body,
      staffReply: r.staff_reply,
      createdAt: r.created_at,
    }));

  return {
    ...base,
    notes: (d.notes ?? {}) as ProductDetail["notes"],
    story: d.story,
    hook: d.hook,
    heatNote: d.heat_note,
    layeringTip: d.layering_tip,
    nose: d.nose,
    seasons: d.seasons ?? [],
    ingredients: d.ingredients,
    allergens: d.allergens,
    seoTitle: d.seo_title,
    seoDescription: d.seo_description,
    sourcingOnRequest: d.sourcing_on_request,
    images,
    harvest: h
      ? {
          id: h.id,
          batch: h.batch,
          region: h.region,
          country: h.country,
          harvestYear: h.harvest_year,
          restedYears: h.rested_years,
          bottles: h.bottles,
          grower: h.grower,
        }
      : null,
    brandIntro: d.brands?.intro ?? null,
    officialUrl: d.official_url,
    layersWith: [...(d.layering_pairs ?? [])]
      .sort((a, b) => a.sort - b.sort)
      .flatMap((l) => {
        const p = byId.get(l.pairs_with);
        return p ? [{ product: p, note: l.note }] : [];
      }),
    reviews,
  };
}

/** Same family first, then same brand; in stock only. */
export async function getSimilar(product: ProductView, limit = 4): Promise<ProductView[]> {
  const catalogue = await getCatalogue();
  return catalogue
    .filter((p) => p.id !== product.id && p.stock !== "sold_out" && p.type === product.type)
    .map((p) => ({
      p,
      score:
        (p.family?.id === product.family?.id ? 3 : 0) +
        (p.shelf === product.shelf ? 1 : 0) +
        p.keyNotes.filter((n) => product.keyNotes.includes(n)).length +
        (p.isBestseller ? 0.5 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}
