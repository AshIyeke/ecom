import "server-only";

import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";
import type { ProductView } from "@/lib/data/catalogue";

export type JournalStep = { title: string; text: string };

export type JournalPost = {
  slug: string;
  title: string;
  summary: string;
  topic: string;
  intro: string | null;
  steps: JournalStep[];
  quote: string | null;
  bundleSlugs: string[];
  productIds: string[];
  readMinutes: number | null;
  heroImage: string | null;
  cardImage: string | null;
  featured: boolean;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

/** Published guides, featured first then by sort (tag `content`, so admin edits show at once). */
export const getJournal = unstable_cache(
  async (): Promise<JournalPost[]> => {
    const { data, error } = await supabasePublic
      .from("journal_posts")
      .select("slug, title, lead, topic, intro, steps, quote, bundle_slugs, product_ids, read_minutes, hero_image_url, card_image_url, featured, published_at, seo_title, seo_description, sort")
      .eq("status", "published")
      .order("featured", { ascending: false })
      .order("sort");
    if (error) throw new Error(`journal: ${error.message}`);
    return (data ?? []).map((r) => ({
      slug: r.slug,
      title: r.title,
      summary: r.lead ?? "",
      topic: r.topic ?? "Guides",
      intro: r.intro,
      steps: Array.isArray(r.steps) ? (r.steps as JournalStep[]) : [],
      quote: r.quote,
      bundleSlugs: r.bundle_slugs ?? [],
      productIds: r.product_ids ?? [],
      readMinutes: r.read_minutes,
      heroImage: r.hero_image_url,
      cardImage: r.card_image_url ?? r.hero_image_url,
      featured: r.featured,
      publishedAt: r.published_at,
      seoTitle: r.seo_title,
      seoDescription: r.seo_description,
    }));
  },
  ["journal"],
  { revalidate: 300, tags: ["content"] },
);

export async function getJournalPost(slug: string) {
  return (await getJournal()).find((p) => p.slug === slug) ?? null;
}

/** "layering" ↔ "Layering", for ?topic= links. */
export const topicSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function productName(p: ProductView) {
  return p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`;
}
