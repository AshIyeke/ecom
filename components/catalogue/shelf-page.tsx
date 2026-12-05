import Image, { type StaticImageData } from "next/image";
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
import { ShelfTabs, SHELVES } from "./shelf-tabs";
import bannerPhoto from "@/public/images/shop/banner-flowers.jpg";
import quizPhoto from "@/public/images/shop/quiz-resin.jpg";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";

const PAGE_SIZE = 24;

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TYPE_LABELS: Record<string, string> = { perfume: "Perfume", body_mist: "Body mist", hair_mist: "Hair mist" };
const MADE_FOR_LABELS: Record<string, string> = { everyone: "Everyone", women: "Women", men: "Men" };

type Props = {
  eyebrow?: string;
  /** Banner photo on the right (top on phone). Defaults to the shop banner. */
  photo?: StaticImageData;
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
  /** Replaces the blush banner (eg the brand page hero). */
  hero?: React.ReactNode;
  /** Section heading over the filter bar in place of the shelf tabs (eg "Kayali on our shelf"). */
  heading?: string;
  /** Replaces the scent quiz and promises strip under the grid. */
  tail?: React.ReactNode;
  /** A two-column panel placed in the grid after the sixth card (eg the layering tile). */
  tile?: React.ReactNode;
};

export async function ShelfPage({ eyebrow, photo = bannerPhoto, title, intro, crumbs, scope, hide = [], searchParams, ranked, defaultSort, empty, basePath, hero, heading, tail, tile }: Props) {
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

  const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const samples = settings.samples?.free_per_order ?? 2;
  const promises = ["Same-day delivery in Lagos", `${WORDS[samples] ?? samples} free samples with every order`, "Card, transfer or USSD"];

  return (
    <>
      {hero ?? (
      /* 01 Banner (Figma Shop 178:323 / phone 179:339 + 179:340): blush title panel, photo right. */
      <section className="flex flex-col-reverse lg:h-[440px] lg:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-2.5 bg-blush px-4 py-6 lg:gap-4 lg:pr-16 lg:pl-12">
          {crumbs && <Breadcrumbs items={crumbs} className="mb-0 [&_ol]:text-[11px] lg:[&_ol]:text-[12px]" />}
          {eyebrow && <p className="text-eyebrow">{eyebrow}</p>}
          <h1 className="text-[30px] leading-tight font-light tracking-[0.02em] uppercase lg:text-[48px]">{title}</h1>
          {intro && <div className="max-w-[480px] text-[13px] leading-[1.5] lg:text-[15px] lg:leading-[1.55]">{intro}</div>}
        </div>
        <div className="relative h-[200px] shrink-0 lg:h-auto lg:w-1/2">
          <Image src={photo} alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" placeholder="blur" className="object-cover" />
        </div>
      </section>
      )}

      <div id="shelf" className={cn("scroll-mt-16 px-4 md:px-8 lg:px-12", heading && "pt-10 lg:pt-24")}>
        {heading ? <h2 className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">{heading}</h2> : <ShelfTabs current={basePath} />}
        <FilterBar groups={groups} total={results.length} shelves={SHELVES} />

        {results.length === 0 ? (
          <div className="border border-line px-6 py-16 text-center">
            {empty ?? (
              <>
                <p className="text-title">Nothing matches those filters</p>
                <p className="mt-3 text-body text-soft">Try removing one, or browse everything on this shelf.</p>
                <Link href={basePath} className="mt-6 inline-flex h-11 items-center border border-ink px-5 text-btn-sm hover:bg-ink hover:text-on-ink">
                  Clear filters
                </Link>
              </>
            )}
          </div>
        ) : (
          <>
            <h2 className="sr-only">{results.length} {results.length === 1 ? "result" : "results"}</h2>
            <ProductGrid products={shown} ranked={ranked} priority tile={tile} />
            <div className="flex flex-col items-center gap-3 pt-4 pb-12 lg:pt-12 lg:pb-0">
              <p className="tabular text-[11px] text-soft lg:text-meta lg:font-normal">
                Showing {shown.length} of {results.length}
              </p>
              {shown.length < results.length && (
                <Link
                  href={`${basePath}?${nextParams.toString()}`}
                  scroll={false}
                  className="flex h-[52px] w-full items-center justify-center border border-ink px-5 text-btn-lg hover:bg-ink hover:text-on-ink lg:w-auto lg:min-w-[280px]"
                >
                  Load more perfumes
                </Link>
              )}
            </div>
          </>
        )}
      </div>

      {tail ?? <>
      {/* 04 Scent quiz (178:526) */}
      <section className="lg:px-12 lg:pt-24">
        <div className="flex flex-col bg-panel lg:h-[420px] lg:flex-row">
          <div className="relative h-[200px] shrink-0 lg:h-auto lg:w-[672px] lg:max-w-[50%]">
            <Image src={quizPhoto} alt="" fill sizes="(min-width: 1024px) 672px, 100vw" placeholder="blur" className="object-cover" />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-4 px-4 py-8 lg:px-16 lg:py-0">
            <h2 className="text-[22px] font-light tracking-[0.02em] uppercase lg:text-[30px]">Not sure where to start?</h2>
            <p className="text-body lg:leading-[1.55]">Answer six questions about what you already wear. We suggest three perfumes and send them as samples first.</p>
            <Link href="/finder" className="flex h-[52px] items-center justify-center self-stretch bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] lg:self-start">
              Take the scent quiz
            </Link>
          </div>
        </div>
      </section>

      {/* 05 Promises (178:535) */}
      <ul className="mt-12 flex flex-col gap-3 bg-[linear-gradient(180deg,#f8ddbe,#f1c394)] px-4 py-6 text-center text-[12px] font-medium tracking-[0.04em] uppercase lg:mt-24 lg:flex-row lg:justify-between lg:px-12 lg:py-7">
        {promises.map((t) => <li key={t}>{t}</li>)}
      </ul>
      </>}
    </>
  );
}
