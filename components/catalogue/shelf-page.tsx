import Link from "next/link";
import {
  applyFilters,
  facets,
  getBrands,
  getCatalogue,
  getFamilies,
  parseFilters,
  SIZE_BUCKETS,
  type CatalogueFilters,
  type ProductView,
} from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { ProductGrid } from "@/components/product/product-card";
import { FilterBar, type FilterGroup } from "./filter-bar";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 24;

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TYPE_LABELS: Record<string, string> = { perfume: "Perfume", body_mist: "Body mist", hair_mist: "Hair mist" };
const MADE_FOR_LABELS: Record<string, string> = { everyone: "Everyone", women: "Women", men: "Men" };

type Props = {
  eyebrow?: string;
  title: string;
  intro?: React.ReactNode;
  crumbs?: Crumb[];
  /** The page's fixed scope, eg shelf: 'own' or brand: ['tom-ford']. */
  scope: CatalogueFilters & { only?: (p: ProductView) => boolean };
  /** Filter groups not to show (already fixed by the page). */
  hide?: ("brand" | "family" | "type" | "for" | "price" | "size")[];
  searchParams: Awaited<SearchParams>;
  ranked?: boolean;
  defaultSort?: CatalogueFilters["sort"];
  empty?: React.ReactNode;
  basePath: string;
};

export async function ShelfPage({ eyebrow, title, intro, crumbs, scope, hide = [], searchParams, ranked, defaultSort, empty, basePath }: Props) {
  const [catalogue, brands, families, settings] = await Promise.all([getCatalogue(), getBrands(), getFamilies(), getSettings()]);
  const bands = settings.price_bands ?? [];

  const { only, ...scopeFilters } = scope;
  const scoped = applyFilters(only ? catalogue.filter(only) : catalogue, scopeFilters, bands);
  const user = parseFilters(searchParams);
  const results = applyFilters(scoped, { ...user, sort: user.sort ?? defaultSort }, bands);

  const f = facets(scoped);
  const groups: FilterGroup[] = [];
  if (!hide.includes("brand") && f.brands.size > 1)
    groups.push({
      key: "brand",
      label: "Brand",
      options: brands.filter((b) => f.brands.has(b.slug)).map((b) => ({ id: b.slug, label: b.name, count: f.brands.get(b.slug) })),
    });
  if (!hide.includes("family"))
    groups.push({
      key: "family",
      label: "Scent family",
      options: families.filter((x) => f.families.has(x.id)).map((x) => ({ id: x.id, label: x.name, gem: x.gem, count: f.families.get(x.id) })),
    });
  if (!hide.includes("type") && f.types.size > 1)
    groups.push({
      key: "type",
      label: "Type",
      options: [...f.types.keys()].map((t) => ({ id: t, label: TYPE_LABELS[t] ?? t, count: f.types.get(t) })),
    });
  if (!hide.includes("price"))
    groups.push({
      key: "price",
      label: "Price",
      options: bands.map((b) => ({
        id: b.id,
        label: b.label,
        count: scoped.filter((p) => p.fromPrice !== null && (b.min === undefined || p.fromPrice >= b.min) && (b.max === undefined || p.fromPrice <= b.max)).length,
      })),
    });
  if (!hide.includes("size"))
    groups.push({
      key: "size",
      label: "Size",
      options: SIZE_BUCKETS.map((s) => ({
        id: s.id,
        label: s.label,
        count: scoped.filter((p) => p.variants.some((v) => s.test(v.sizeMl ?? 0, v.isSample))).length,
      })),
    });
  if (!hide.includes("for") && f.madeFor.size > 1)
    groups.push({
      key: "for",
      label: "Made for",
      options: ["everyone", "women", "men"].filter((m) => f.madeFor.has(m)).map((m) => ({ id: m, label: MADE_FOR_LABELS[m], count: f.madeFor.get(m) })),
    });

  const page = Math.max(1, Number(searchParams.page) || 1);
  const shown = results.slice(0, page * PAGE_SIZE);
  const nextParams = new URLSearchParams(
    Object.entries(searchParams).flatMap(([k, v]) => (v === undefined ? [] : [[k, Array.isArray(v) ? v.join(",") : v]])),
  );
  nextParams.set("page", String(page + 1));

  return (
    <div className="px-edge pt-8 pb-section lg:pt-12">
      {crumbs && <Breadcrumbs items={crumbs} />}
      <header className="mb-8 max-w-3xl lg:mb-12">
        {eyebrow && <p className="text-eyebrow mb-3">{eyebrow}</p>}
        <h1 className="text-h2">{title}</h1>
        {intro && <div className="text-body-lg mt-4 text-soft">{intro}</div>}
      </header>

      <FilterBar groups={groups} total={results.length} />

      {results.length === 0 ? (
        <div className="border border-line px-6 py-16 text-center">
          {empty ?? (
            <>
              <p className="text-title">Nothing matches those filters</p>
              <p className="mt-3 text-body text-soft">Try removing one, or browse everything on this shelf.</p>
              <Button asChild variant="secondary" size="sm" className="mt-6">
                <Link href={basePath}>Clear filters</Link>
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          <h2 className="sr-only">{results.length} {results.length === 1 ? "result" : "results"}</h2>
          <ProductGrid products={shown} ranked={ranked} priority />
          {shown.length < results.length && (
            <div className="mt-12 flex flex-col items-center gap-4">
              <p className="tabular text-meta font-normal text-soft">
                Showing {shown.length} of {results.length}
              </p>
              <Button asChild variant="secondary">
                <Link href={`${basePath}?${nextParams.toString()}`} scroll={false}>Show more</Link>
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
