import { getJournal } from "@/lib/data/journal";
import type { MetadataRoute } from "next";
import { getBrands, getCatalogue, getFamilies } from "@/lib/data/catalogue";
import { getBundles } from "@/lib/data/bundles";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Public, indexable pages only: no account, bag, checkout, search or filtered URLs. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, brands, families, bundles] = await Promise.all([getCatalogue(), getBrands(), getFamilies(), getBundles("layering")]);
  const journal = await getJournal().catch(() => []);
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "weekly") => ({
    url: `${SITE}${path}`,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "daily"),
    ...["/our-perfumes", "/designer-brands", "/body-mists", "/shop", "/bestsellers", "/new"].map((p) => page(p, 0.9, "daily")),
    ...["/brands", "/gifts", "/discovery", "/layering", "/finder"].map((p) => page(p, 0.7)),
    ...["/about", "/authenticity", "/delivery", "/returns", "/help", "/contact", "/track"].map((p) => page(p, 0.5, "monthly")),
    ...["/privacy", "/terms", "/cookies"].map((p) => page(p, 0.2, "yearly")),
    ...brands.map((b) => page(`/brands/${b.slug}`, 0.6)),
    ...families.map((f) => page(`/families/${f.id}`, 0.6)),
    ...bundles.map((b) => page(`/layering/${b.slug}`, 0.5)),
    page("/journal", 0.6),
    ...journal.map((j) => page(`/journal/${j.slug}`, 0.5)),
    ...products.map((p) => ({ ...page(`/p/${p.slug}`, 0.8), ...(p.publishedAt ? { lastModified: new Date(p.publishedAt) } : {}) })),
  ];
}
