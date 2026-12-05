import type { Metadata } from "next";
import Link from "next/link";
import { searchCatalogue } from "@/lib/data/search";
import { applyFilters, getFamilies, parseFilters, SIZE_BUCKETS } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { ProductCard } from "@/components/product/product-card";
import { FilterBar, type FilterGroup } from "@/components/catalogue/filter-bar";
import { SearchPanel } from "@/components/search/search-panel";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;

const BTN_SOLID = "flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]";
const BTN_OUTLINE = "flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink";

/** Search results (Figma 251:1057 / phone 251:1220): query panel with Also try and tabs, shelf filters, grid with the quiz tile, matching brands and notes. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const r = await searchCatalogue(q);

  if (r.q.length < 2) {
    return (
      <div className="lg:pb-12">
        <h1 className="sr-only">Search</h1>
        <SearchPanel />
      </div>
    );
  }

  const [families, settings] = await Promise.all([getFamilies(), getSettings()]);
  const bands = settings.price_bands ?? [];
  const user = parseFilters(sp);
  const shelves = typeof sp.shelf === "string" ? sp.shelf.split(",").filter((s) => s === "own" || s === "designer") : [];
  const rank = new Map(r.products.map((p, i) => [p.id, i]));
  let results = applyFilters(r.products, user, bands).filter((p) => !shelves.length || shelves.includes(p.shelf));
  if (!user.sort) results = results.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!); // best match first

  const in_ = r.products;
  const groups: FilterGroup[] = [
    {
      key: "shelf",
      label: "Shelf",
      options: [
        { id: "own", label: "Our own perfumes", count: in_.filter((p) => p.shelf === "own").length },
        { id: "designer", label: "Designer brands", count: in_.filter((p) => p.shelf === "designer").length },
      ].filter((o) => o.count > 0),
    },
    {
      key: "family",
      label: "Scent family",
      options: families
        .map((f) => ({ id: f.id, label: f.name, gem: f.gem, count: in_.filter((p) => p.family?.id === f.id).length }))
        .filter((o) => o.count > 0),
    },
    {
      key: "price",
      label: "Price",
      options: bands.map((b) => ({
        id: b.id,
        label: b.label,
        count: in_.filter((p) => p.fromPrice !== null && (b.min === undefined || p.fromPrice >= b.min) && (b.max === undefined || p.fromPrice <= b.max)).length,
      })),
    },
    {
      key: "size",
      label: "Size",
      options: SIZE_BUCKETS.map((s) => ({ id: s.id, label: s.label, count: in_.filter((p) => p.variants.some((v) => s.test(v.sizeMl ?? 0, v.isSample))).length })),
    },
  ].filter((g) => g.options.length > 1);

  const matches = [
    ...r.brands.slice(0, 2).map((b) => ({ kind: "Brand", name: b.name, text: "See the brand page", href: `/brands/${b.slug}` })),
    ...r.notes.slice(0, 3).map((n) => ({ kind: "Note", name: n.name, text: `See every perfume with ${n.name.toLowerCase()}`, href: `/shop?notes=${encodeURIComponent(n.name.toLowerCase())}` })),
    ...r.families.slice(0, 1).map((f) => ({ kind: "Scent family", name: f.name, text: "See the family", href: `/families/${f.id}` })),
  ].slice(0, 3);
  const tabs = [
    { label: "Perfumes", count: r.products.length, href: "#results" },
    { label: "Brands", count: r.brands.length, href: "#matches" },
    { label: "Notes", count: r.notes.length, href: "#matches" },
  ];
  const total = r.products.length;
  // Fourth tile on desktop (Figma 251:1149); after a full row of two on the phone.
  const quizTile = (where: "lg" | "phone") => (
    <li key={`quiz-${where}`} className={where === "lg" ? "hidden lg:block" : "col-span-2 lg:hidden"}>
      <Link href="/finder" className="flex h-full min-h-80 flex-col justify-center gap-4 bg-peach px-6 py-8 lg:px-7">
        <span className="text-[11px] font-medium tracking-[0.05em] uppercase">Not quite it?</span>
        <span className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">Five questions to your scent</span>
        <span className="text-[15px] leading-[1.5]">Take the scent quiz and we suggest three perfumes, with samples.</span>
        <span className={cn(BTN_SOLID, "w-full")}>Take the quiz</span>
      </Link>
    </li>
  );

  return (
    <>
      {/* 01 Query (251:1075) */}
      <section className="flex flex-col gap-4 bg-panel px-4 pt-8 lg:gap-5 lg:px-12 lg:pt-14">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Search</p>
        <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[48px]" aria-live="polite">
          {total === 0 ? <>No results for &ldquo;{r.q}&rdquo;</> : <>{total}{total === 48 ? "+" : ""} {total === 1 ? "result" : "results"} for &ldquo;{r.q}&rdquo;</>}
        </h1>
        {r.related.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] text-soft">Also try</span>
            {r.related.map((t) => (
              <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="border border-ink px-3.5 py-2 text-[13px] hover:bg-canvas">{t}</Link>
            ))}
          </div>
        )}
        <nav aria-label="Result types" className="-mx-4 flex gap-8 overflow-x-auto border-b border-line px-4 pt-3 text-[13px] whitespace-nowrap [scrollbar-width:none] lg:mx-0 lg:px-0 lg:pt-5">
          {tabs.map((t, i) => {
            const inner = (
              <>
                <span className="font-medium tracking-[0.03em] uppercase">{t.label}</span>
                <span className="text-caramel">{t.count}</span>
              </>
            );
            const cls = cn("flex gap-1.5 pb-4", i === 0 ? "-mb-px border-b-2 border-ink" : "text-soft");
            return t.count > 0 && (i === 0 || matches.length > 0) ? (
              <a key={t.label} href={t.href} aria-current={i === 0 ? "true" : undefined} className={cn(cls, "hover:text-ink")}>{inner}</a>
            ) : (
              <span key={t.label} className={cls}>{inner}</span>
            );
          })}
        </nav>
      </section>

      <div id="results" className="scroll-mt-24 px-4 md:px-8 lg:px-12">
        {total > 0 ? (
          <>
            <FilterBar groups={groups} total={results.length} featuredLabel="Best match" />
            {results.length === 0 ? (
              <div className="border border-line px-6 py-16 text-center">
                <p className="text-title">Nothing matches those filters</p>
                <Link href={`/search?q=${encodeURIComponent(r.q)}`} className="mt-6 inline-flex h-11 items-center border border-ink px-5 text-btn-sm hover:bg-ink hover:text-on-ink">Clear filters</Link>
              </div>
            ) : (
              <>
              <h2 className="sr-only">Perfumes</h2>
              <ul className="grid-products">
                {results.flatMap((p, i) => [
                  ...(i === 3 ? [quizTile("lg")] : []),
                  ...(i === 4 ? [quizTile("phone")] : []),
                  <li key={p.id}><ProductCard product={p} priority={i < 4} /></li>,
                ])}
                {results.length <= 3 && quizTile("lg")}
                {results.length <= 4 && quizTile("phone")}
              </ul>
              </>
            )}
          </>
        ) : (
          <div className="my-10 flex flex-col items-center gap-4 border border-line px-6 py-16 text-center lg:my-16">
            <p className="text-[24px] font-light uppercase">We couldn&rsquo;t find that one</p>
            <p className="max-w-md text-[15px] text-soft">
              Check the spelling, search by a note like oud or vanilla, or ask us to find it. We source designer perfumes on request.
            </p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <Link href={`/contact?find=${encodeURIComponent(r.q)}`} className={BTN_SOLID}>Ask us to find it</Link>
              <Link href="/finder" className={BTN_OUTLINE}>Take the scent quiz</Link>
            </div>
          </div>
        )}
      </div>

      {/* 03 Brands and notes that match (251:1155) */}
      {matches.length > 0 && (
        <section id="matches" aria-labelledby="matches-title" className="mt-12 flex scroll-mt-24 flex-col gap-6 border-t border-line px-4 pt-10 pb-14 lg:mt-24 lg:px-12 lg:pt-16 lg:pb-24">
          <h2 id="matches-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[28px]">Brands and notes that match</h2>
          <ul className="grid gap-3 lg:grid-cols-3 lg:gap-6">
            {matches.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="flex items-center justify-between gap-4 bg-panel px-6 py-[22px] hover:bg-[#f3eee5]">
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">{m.kind}</span>
                    <span className="truncate text-[20px] font-light uppercase">{m.name}</span>
                    <span className="text-[13px] text-soft">{m.text}</span>
                  </span>
                  <span aria-hidden className="text-[20px] font-light">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
