import type { Metadata } from "next";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { getBrands, getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BrandFinder, BrandRequest, EveryBrand, type BrandRow } from "./brand-tools";

export const metadata: Metadata = {
  title: "Brands A to Z",
  description: "Every perfume brand at Oud & Origin, from our own house to Tom Ford, Creed, Amouage and Kayali. Every designer bottle is checked by hand.",
  alternates: { canonical: "/brands" },
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const isMist = (p: ProductView) => p.type === "body_mist" || p.type === "hair_mist";

/** Brands A to Z (Figma 268:1340 / 269:1353): hero with search and letter index, on the shelf now, every brand, ask for a brand. */
export default async function Brands() {
  const [brands, catalogue] = await Promise.all([getBrands(), getCatalogue()]);
  const byBrand = new Map<string, ProductView[]>();
  for (const p of catalogue) byBrand.set(p.brandSlug, [...(byBrand.get(p.brandSlug) ?? []), p]);

  const listed = brands.filter((b) => byBrand.get(b.slug)?.length);
  const rows: BrandRow[] = listed.map((b) => {
    const list = byBrand.get(b.slug)!;
    const mists = list.filter(isMist).length;
    const kind = b.is_own ? "own" : mists > list.length - mists ? "mists" : "designer";
    const letter = /[a-z]/i.test(b.name[0]) ? b.name[0].toUpperCase() : "#";
    return { slug: b.slug, name: b.name, letter, kind };
  });
  const letters = new Set(rows.map((r) => r.letter));
  const houses = rows.filter((r) => r.kind !== "own").length;
  const hasOwn = rows.some((r) => r.kind === "own");

  // On the shelf now: each outside brand's best-known bottle that is in stock and has a photo, bestsellers first.
  const score = (p: ProductView) => (p.isBestseller ? 1000 - (p.bestsellerRank ?? 99) : 0) + (p.ratingCount ?? 0);
  const shelf = listed
    .filter((b) => !b.is_own)
    .map((b) => {
      const pick = byBrand.get(b.slug)!.filter((p) => p.image && p.stock !== "sold_out" && p.fromPrice != null).sort((x, y) => score(y) - score(x))[0];
      return pick ? { brand: b, product: pick } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => score(b.product) - score(a.product))
    .slice(0, 5);

  return (
    <>
      {/* 01 Hero (268:1358 / 269:1364) */}
      <section className="flex flex-col gap-4 bg-peach px-4 pt-8 pb-6 lg:gap-6 lg:px-12 lg:pt-[72px] lg:pb-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-20">
          <div className="flex flex-1 flex-col gap-4 lg:gap-5">
            <p className={EYEBROW}>Brands A to Z</p>
            <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[64px]">Perfume brands we stock, A to Z</h1>
            <p className="text-[15px] leading-[1.55] lg:text-[17px]">
              {WORDS[houses] ?? houses} perfume {houses === 1 ? "house" : "houses"}{hasOwn ? " and our own line" : ""}. Every designer bottle is checked by hand before it goes on the shelf.
            </p>
          </div>
          <BrandFinder brands={rows.map(({ slug, name }) => ({ slug, name }))} />
        </div>
        <nav aria-label="Jump to a letter" className="flex flex-wrap lg:justify-between lg:border-t lg:border-ink lg:pt-5">
          {ALPHABET.map((l) =>
            letters.has(l) ? (
              <a key={l} href={`#letter-${l}`} className="flex h-11 w-[39px] items-center justify-center text-[15px] font-medium underline underline-offset-2 lg:h-auto lg:w-auto">{l}</a>
            ) : (
              <span key={l} aria-hidden className="hidden text-[15px] text-[#b9b2a6] lg:inline">{l}</span>
            ),
          )}
        </nav>
      </section>

      {/* 02 On the shelf now (268:1394 / 269:1390) */}
      {shelf.length > 0 && (
        <section aria-labelledby="shelf-title" className="flex flex-col gap-4 py-10 lg:gap-10 lg:px-12 lg:py-24">
          <h2 id="shelf-title" className="px-4 text-[22px] leading-[1.05] font-light uppercase lg:px-0 lg:text-[36px]">On the shelf now</h2>
          <ul className="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0">
            {shelf.map(({ brand, product }) => {
              const perfume = product.displayName.split(" | ")[0];
              return (
                <li key={brand.slug} className="w-[150px] shrink-0 snap-start lg:w-auto">
                  <Link href={`/brands/${brand.slug}`} className="group flex flex-col gap-2 lg:gap-3.5">
                    <span className="relative block h-[190px] overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:h-[320px]">
                      <ProductPhoto
                        src={product.image!.url}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 20vw, 150px"
                        className={cn("transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none", product.image!.url.startsWith("/") ? "object-cover" : "object-contain p-6 mix-blend-multiply lg:p-10")}
                      />
                    </span>
                    <span className="text-[14px] font-bold tracking-[0.02em] uppercase lg:text-[18px]">{brand.name}</span>
                    <span className="text-[13px] text-soft">
                      <span className="hidden lg:inline">{perfume}{isMist(product) ? " body mist" : ""} · </span>
                      <span className="lg:hidden">From </span>
                      <span className="hidden lg:inline">from </span>
                      {naira(product.fromPrice)}
                    </span>
                    <span className="hidden text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 lg:block">See {brand.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 03 Every brand (268:1422 / 269:1414) */}
      <section aria-labelledby="every-title" className="bg-panel px-4 pt-10 pb-10 lg:px-12 lg:py-24">
        <EveryBrand brands={rows} />
      </section>

      {/* 04 Ask for a brand (268:1506 / 269:1488) */}
      <section aria-labelledby="ask-title" className="flex flex-col gap-4 bg-ink px-4 py-10 text-on-ink lg:flex-row lg:items-center lg:gap-20 lg:px-12 lg:py-20">
        <div className="flex flex-1 flex-col gap-3 lg:gap-4">
          <p className={cn(EYEBROW, "text-[#e2b38a]")}>Not on the list?</p>
          <h2 id="ask-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[44px]">Ask us for a brand</h2>
          <p className="text-[14px] leading-[1.55] text-[#d8d2c8] lg:text-[16px]">
            <span className="hidden lg:inline">Tell us the house and the perfume. </span>If we can source a sealed bottle, we will message you with a price before you pay anything.
          </p>
        </div>
        <BrandRequest />
      </section>
    </>
  );
}
