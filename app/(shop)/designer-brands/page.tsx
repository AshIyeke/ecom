import type { Metadata } from "next";
import Link from "next/link";
import { InkBand, InkSteps, ShelfHero } from "@/components/catalogue/shelf-hero";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { getBrands, getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { contactLinks } from "@/lib/contact-links";
import { cn } from "@/lib/utils";
import flacon from "@/public/images/shelves/designer-flacon.jpg";

export const metadata: Metadata = {
  title: "Designer brands",
  description: "Tom Ford, Creed, Amouage, Kayali and more, sealed and checked by hand in Lagos. Same-day delivery across Lagos.",
  alternates: { canonical: "/designer-brands" },
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const CHECKS = [
  { title: "Batch code", text: "The code on the box matches the code on the bottle." },
  { title: "Seal and wrap", text: "Cellophane, folds and print match the house standard." },
  { title: "Cap and sprayer", text: "Weight, fit and the spray pattern are right." },
  { title: "Colour and scent", text: "Juice colour and the opening match a reference bottle." },
];
const isMist = (p: ProductView) => p.type === "body_mist" || p.type === "hair_mist";

function countLine(list: ProductView[]) {
  const mists = list.filter(isMist).length;
  const perfumes = list.length - mists;
  if (!mists) return `${perfumes} ${perfumes === 1 ? "perfume" : "perfumes"}`;
  if (!perfumes) return `${mists} ${mists === 1 ? "body mist" : "body mists"}`;
  return `${list.length} bottles`;
}

/** Designer brands (Figma 329:1929 / 330:1948): split intro, brands on this shelf, shelf with a layering tile, four checks, sourcing on request. */
export default async function DesignerBrands({ searchParams }: { searchParams: SearchParams }) {
  const [catalogue, brands, settings] = await Promise.all([getCatalogue(), getBrands(), getSettings()]);
  const shelf = catalogue.filter((p) => p.shelf === "designer");
  const byBrand = new Map<string, ProductView[]>();
  for (const p of shelf) byBrand.set(p.brandSlug, [...(byBrand.get(p.brandSlug) ?? []), p]);
  const strip = brands
    .filter((b) => !b.is_own && byBrand.has(b.slug))
    .map((b) => ({ ...b, list: byBrand.get(b.slug)! }))
    .sort((a, b) => b.list.length - a.list.length)
    .slice(0, 5);
  const whatsapp = contactLinks(settings).whatsapp;

  const hero = (
    <>
      <ShelfHero
        crumb="Designer brands"
        eyebrow="Sealed, checked, kept in Lagos"
        title="Designer brands"
        text="Perfumes and body mists from the houses you already know, in stock at the atelier and checked by hand before they leave. Same-day delivery across Lagos."
        photo={flacon}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
          <Link href="#shelf" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Shop all designer</Link>
          <Link href="/authenticity" className={LINK}>How we check every bottle</Link>
        </div>
      </ShelfHero>

      {/* 02 Brand strip (329:1967) */}
      {strip.length > 0 && (
        <section aria-labelledby="strip-title" className="flex flex-col gap-4 px-4 pt-8 md:px-8 lg:px-12 lg:pt-12">
          <div className="flex items-center justify-between gap-4">
            <h2 id="strip-title" className={cn(EYEBROW, "text-soft")}>Brands on this shelf</h2>
            <Link href="/brands" className={LINK}>All brands A to Z</Link>
          </div>
          <ul className="flex overflow-x-auto border border-ink [scrollbar-width:none]">
            {strip.map((b, i) => (
              <li key={b.slug} className={cn("min-w-[150px] flex-1", i > 0 && "border-l border-ink")}>
                <Link href={`/brands/${b.slug}`} className="flex h-full flex-col items-center justify-center gap-2 px-4 py-5 text-center hover:bg-panel lg:px-6 lg:py-7">
                  <span className="text-[16px] font-light tracking-[0.04em] uppercase lg:text-[20px]">{b.name}</span>
                  <span className="text-[12px] text-soft">{countLine(b.list)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );

  const tile = (
    <Link href="/layering" className="group flex h-full min-h-[280px] flex-col justify-center gap-3.5 bg-panel px-6 py-10 lg:gap-4 lg:px-12">
      <span className={cn(EYEBROW, "text-caramel")}>Layering</span>
      <span className="text-[22px] leading-[1.05] font-light uppercase lg:text-[28px]">Wear a mist under a perfume</span>
      <span className="text-[14px] leading-[1.55] text-soft">Spray the mist on skin after a shower, the perfume on top. Our sets pair one of each at a lower price.</span>
      <span className={cn(LINK, "pt-2 group-hover:no-underline")}>See layering sets</span>
    </Link>
  );

  const tail = (
    <>
      {/* 05 Checked by hand (329:2121) */}
      <InkBand
        id="checks-title"
        className="mt-12 lg:mt-24"
        eyebrow="Authentic, or every naira back"
        title="Four checks on every designer bottle"
        text="Every box is opened, checked and sealed again at the atelier before it goes on this shelf."
        link={{ href: "/authenticity", label: "Read about authenticity" }}
      >
        <InkSteps steps={CHECKS} />
      </InkBand>

      {/* 06 Sourcing on request (329:2147) */}
      <section aria-labelledby="source-title" className="flex flex-col gap-6 px-4 py-12 lg:flex-row lg:items-end lg:gap-16 lg:px-16 lg:py-[104px]">
        <div className="flex flex-1 flex-col gap-3.5 uppercase lg:gap-5">
          <p className={cn(EYEBROW, "text-caramel")}>Not on the shelf?</p>
          <h2 id="source-title" className="text-[36px] leading-none font-light tracking-[0.04em] lg:text-[72px]">Name the perfume. We find it.</h2>
        </div>
        <div className="flex flex-col gap-5 lg:w-[400px] lg:shrink-0">
          <p className="text-[14px] leading-[1.55] text-soft lg:text-[15px]">
            Send the brand and the size{whatsapp ? " on WhatsApp" : ""}. We tell you the price and how long it takes before you pay anything.
          </p>
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex h-[52px] items-center justify-center bg-ink px-6 text-btn-lg text-on-ink hover:bg-[#33332f]">Ask on WhatsApp</a>
          ) : (
            <Link href="/brands#ask-title" className="flex h-[52px] items-center justify-center bg-ink px-6 text-btn-lg text-on-ink hover:bg-[#33332f]">Ask us for a perfume</Link>
          )}
        </div>
      </section>
    </>
  );

  return (
    <ShelfPage
      title="Designer brands"
      hero={hero}
      tile={tile}
      tail={tail}
      scope={{ shelf: "designer" }}
      searchParams={await searchParams}
      basePath="/designer-brands"
    />
  );
}
