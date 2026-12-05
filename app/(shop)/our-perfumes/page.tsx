import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { InkBand, ShelfFacts, ShelfHero } from "@/components/catalogue/shelf-hero";
import { getBundles } from "@/lib/data/bundles";
import { getCatalogue, getHarvests } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FAMILY_PHOTOS } from "@/lib/family-photos";
import attar from "@/public/images/about/attar.jpg";

export const metadata: Metadata = {
  title: "Our perfumes",
  description: "Extraits de parfum from single-origin agarwood, numbered by batch and made in Lagos.",
  alternates: { canonical: "/our-perfumes" },
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const mode = (xs: number[]) => xs.sort((a, b) => xs.filter((x) => x === b).length - xs.filter((x) => x === a).length)[0];

/** Our own perfumes (Figma 324:1870 / 325:1887): split intro with facts, shelf tabs and filters, grid, harvest batches, discovery set. */
export default async function OurPerfumes({ searchParams }: { searchParams: SearchParams }) {
  const [catalogue, harvests, discovery, settings] = await Promise.all([getCatalogue(), getHarvests(), getBundles("discovery_fixed"), getSettings()]);
  const own = catalogue.filter((p) => p.shelf === "own");
  const sizes = own.flatMap((p) => p.variants.filter((v) => !v.isSample && v.sizeMl).map((v) => v.sizeMl!));
  const size = sizes.length ? mode(sizes) : null;
  const kinds = own.map((p) => p.concentration).filter((c): c is string => !!c);
  const concentration = kinds.sort((a, b) => kinds.filter((x) => x === b).length - kinds.filter((x) => x === a).length)[0] ?? null;

  // Batches on the shelf: each own perfume with its harvest, newest harvest first.
  const batches = own
    .map((p) => ({ p, h: harvests.find((h) => h.id === p.harvestId) }))
    .filter((x): x is { p: typeof x.p; h: NonNullable<typeof x.h> } => !!x.h)
    .sort((a, b) => (a.h.harvest_year ?? 0) - (b.h.harvest_year ?? 0))
    .slice(0, 3);
  const rest = batches.length ? mode(batches.map((b) => b.h.rested_years ?? 0).filter(Boolean)) : null;
  const house = discovery[0];
  const vialMl = house?.vialMl ?? settings.samples?.size_ml ?? 2;

  const facts: [string, string][] = [
    [String(own.length), own.length === 1 ? "perfume on the shelf" : "perfumes on the shelf"],
    ...(size ? [[`${size} ml`, concentration?.toLowerCase() ?? "each bottle"] as [string, string]] : []),
    ...(rest ? [[`${rest} years`, "each harvest rests"] as [string, string]] : []),
  ];

  const hero = (
    <ShelfHero
      crumb="Our own perfumes"
      eyebrow="The house line · made in Ikoyi"
      title="Our own perfumes"
      text="Extraits blended and bottled at our atelier on Awolowo Road. Every label names its batch, the region the agarwood came from and the year it was harvested."
      photo={FAMILY_PHOTOS["oud-smoky"]}
    >
      <ShelfFacts facts={facts} />
    </ShelfHero>
  );

  const tail = (
    <>
      {/* 04 Harvest story (324:2011) */}
      {batches.length > 0 && (
        <InkBand
          id="harvest-title"
          className="mt-12 lg:mt-24"
          eyebrow="Where each batch begins"
          title="The number on the bottle is the harvest"
          text={`We buy agarwood one harvest at a time, let it rest${rest ? ` for ${rest} years` : ""}, then blend one perfume from it. When a batch is gone, that number does not come back.`}
          link={{ href: "/about#harvests", label: "See the harvest origins" }}
        >
          <ul className="mt-8 grid gap-5 lg:mt-14 lg:gap-6 lg:grid-cols-3">
            {batches.map(({ p, h }) => (
              <li key={p.id} className="flex items-start gap-4 border-t border-[#4a4540] pt-5 lg:flex-col lg:gap-3 lg:pt-6">
                <p className={cn(EYEBROW, "hidden text-[#e2b38a] lg:block")}>Batch</p>
                <p className="w-[76px] shrink-0 text-[64px] leading-[0.9] font-light text-[#e2b38a] lg:w-auto lg:text-[120px]"><span className="sr-only">Batch </span>{h.batch}</p>
                <div className="flex flex-col gap-1.5 lg:gap-3">
                <p className="text-[16px] font-light tracking-[0.02em] uppercase lg:text-[20px]">{[h.region, h.country].filter(Boolean).join(", ")}</p>
                <p className="text-[13px] text-[#d8d2c8]">Harvest {h.harvest_year}{h.rested_years ? ` · rested ${h.rested_years} years` : ""}</p>
                <Link href={`/p/${p.slug}`} className="pt-1 text-[13px] font-light lg:pt-3 tracking-[0.02em] uppercase hover:underline"><b className="font-bold">{p.name}</b>{p.number && <> | {p.number}</>}</Link>
                </div>
              </li>
            ))}
          </ul>
        </InkBand>
      )}

      {/* 05 Try them first (324:2042) */}
      {house && (
        <section aria-labelledby="try-title" className={cn("flex flex-col lg:h-[620px] lg:flex-row", batches.length === 0 && "mt-12 lg:mt-24")}>
          <div className="relative h-[240px] lg:h-auto lg:w-1/2 lg:shrink-0">
            <Image src={attar} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-4 bg-panel px-4 py-10 lg:gap-5 lg:px-24">
            <p className={cn(EYEBROW, "text-caramel")}>Discovery set</p>
            <h2 id="try-title" className="text-[24px] leading-[1.05] font-light uppercase lg:text-[36px]">Wear each one for a day before you choose</h2>
            <p className="text-[14px] leading-[1.55] text-soft lg:text-[15px]">Our own perfumes in {vialMl} ml vials, {naira(house.price)}. The full price comes off your first bottle.</p>
            <div className="flex flex-col gap-4 pt-1 lg:flex-row lg:items-center lg:gap-5 lg:pt-3">
              <Link href="/discovery" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Get the discovery set</Link>
              <Link href="/finder" className={LINK}>Take the scent quiz</Link>
            </div>
          </div>
        </section>
      )}
      <div aria-hidden className="h-12 lg:h-24" />
    </>
  );

  return (
    <ShelfPage
      title="Our own perfumes"
      hero={hero}
      tail={tail}
      scope={{ shelf: "own" }}
      hide={["brand", "type", "for"]}
      searchParams={await searchParams}
      basePath="/our-perfumes"
    />
  );
}
