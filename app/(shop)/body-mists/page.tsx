import type { Metadata } from "next";
import { InkBand, InkSteps, ShelfFacts, ShelfHero } from "@/components/catalogue/shelf-hero";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { AddBundleButton } from "@/components/product/add-bundle";
import { ProductCard } from "@/components/product/product-card";
import { getBundles, type BundleView } from "@/lib/data/bundles";
import { getCatalogue } from "@/lib/data/catalogue";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import hands from "@/public/images/shelves/body-mists-hands.jpg";

export const metadata: Metadata = {
  title: "Body and hair mists",
  description: "Light body and hair mists to wear alone or layer under a perfume, alone or in a set with one of our own perfumes.",
  alternates: { canonical: "/body-mists" },
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const STEPS = [
  { title: "Mist on damp skin", text: "Right after a shower, arms, neck and hair, from a hand away." },
  { title: "Perfume on top", text: "Two sprays where the mist went: neck and inner wrists." },
  { title: "Mist again later", text: "One more spray in the afternoon. The perfume is still there." },
];
const mostCommon = <T,>(xs: T[]) => [...xs].sort((a, b) => xs.filter((x) => x === b).length - xs.filter((x) => x === a).length)[0];

function nameParts(item: BundleView["items"][number]) {
  const p = item.product;
  if (p.shelf === "own") return { lead: p.name, rest: p.number ? ` | ${p.number}` : "" };
  const [base, number] = p.displayName.split(" | ");
  return { lead: p.brandName, rest: ` ${base}${number ? ` ${number}` : ""}` };
}

/** Body mists (Figma 333:1990 / 334:2007): split intro with facts, the mist shelf, mists with what to layer them with, how to wear a mist. */
export default async function BodyMists({ searchParams }: { searchParams: SearchParams }) {
  const [catalogue, sets] = await Promise.all([getCatalogue(), getBundles("layering")]);
  const mists = catalogue.filter((p) => p.type === "body_mist" || p.type === "hair_mist");
  const sizes = mists.flatMap((p) => p.variants.filter((v) => !v.isSample && v.sizeMl).map((v) => v.sizeMl!));
  const size = sizes.length ? mostCommon(sizes) : null;
  const prices = mists.filter((p) => p.stock !== "sold_out").map((p) => p.fromPrice).filter((n): n is number => n != null);
  const from = prices.length ? Math.min(...prices) : null;

  // Each set as mist + perfume; only sets that can be bought and have both halves.
  const rows = sets
    .map((s) => ({ set: s, mist: s.items.find((i) => i.role === "mist"), perfume: s.items.find((i) => i.role === "perfume") }))
    .filter((r): r is { set: BundleView; mist: NonNullable<typeof r.mist>; perfume: NonNullable<typeof r.perfume> } => !!r.mist && !!r.perfume && r.set.price != null);

  const facts: [string, string][] = [
    ...(size ? [[`${size} ml`, "most mists"] as [string, string]] : []),
    ...(from ? [[naira(from), "from"] as [string, string]] : []),
    ...(rows.length ? [[`${rows.length} ${rows.length === 1 ? "set" : "sets"}`, "mist plus perfume"] as [string, string]] : []),
  ];

  const hero = (
    <ShelfHero
      crumb="Body mists"
      eyebrow="Wear it under your perfume"
      title="Body mists"
      text="Light, sweet mists for skin and hair. Spray one after a shower, then wear a perfume on top so it lasts the day."
      photo={hands}
    >
      {facts.length > 0 && <ShelfFacts facts={facts} />}
    </ShelfHero>
  );

  const tail = (
    <>
      {/* 03 Mists and what to layer them with (333:2055) */}
      {rows.length > 0 && (
        <section aria-labelledby="layer-title" className="mt-12 px-4 md:px-8 lg:mt-24 lg:px-12">
          <p className={cn(EYEBROW, "text-caramel")}>Layering sets</p>
          <h2 id="layer-title" className="mt-3.5 text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">Mists and what to wear them with</h2>
          <ul className="mt-6 flex flex-col gap-10 lg:mt-10 lg:gap-12">
            {rows.map(({ set, mist, perfume }) => {
              const m = nameParts(mist);
              const p = nameParts(perfume);
              return (
                <li key={set.id} className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:gap-6">
                  <div className="flex items-center gap-2 lg:contents">
                    <div className="min-w-0 flex-1 lg:w-[318px] lg:flex-none"><ProductCard product={mist.product} /></div>
                    <span aria-hidden className="shrink-0 text-[24px] font-light text-soft lg:self-center lg:text-[32px]">+</span>
                    <div className="min-w-0 flex-1 lg:w-[318px] lg:flex-none"><ProductCard product={perfume.product} /></div>
                  </div>
                  <div className="flex flex-col justify-center gap-3.5 bg-panel px-5 py-6 lg:flex-1 lg:px-10">
                    <p className={cn(EYEBROW, "text-caramel")}>Layer it with</p>
                    <h3 className="text-[18px] leading-[1.2] font-light tracking-[0.04em] uppercase lg:text-[22px]">
                      <b className="font-bold">{m.lead}</b>{m.rest} + <b className="font-bold">{p.lead}</b>{p.rest}
                    </h3>
                    {set.description && <p className="text-[14px] leading-[1.5] text-soft">{set.description}</p>}
                    <p className="flex flex-wrap items-baseline gap-3 pt-1.5">
                      <span className="tabular text-[20px] font-medium">{naira(set.price)}</span>
                      {set.listPrice != null && set.price != null && set.listPrice > set.price && <s className="tabular text-[14px] text-soft">{naira(set.listPrice)}</s>}
                      <span className="text-[13px] text-soft">as a set</span>
                    </p>
                    <AddBundleButton slug={set.slug} label={set.soldOut ? "Sold out" : "Add the set"} disabled={set.soldOut} name={set.name} block buttonClassName="h-[52px] w-full text-btn-lg" />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 04 How to wear a mist (333:2134) */}
      <InkBand
        id="wear-title"
        className="mt-12 lg:mt-24"
        eyebrow="Three sprays, in this order"
        title="How to wear a mist with a perfume"
        text="A mist is lighter than a perfume, so it goes first and close to the skin. The perfume sits on top and holds it there."
        link={{ href: "/layering", label: "Read the layering guide" }}
      >
        <InkSteps steps={STEPS} />
      </InkBand>
      <div aria-hidden className="h-12 lg:h-24" />
    </>
  );

  return (
    <ShelfPage
      title="Body mists"
      hero={hero}
      tail={tail}
      scope={{ type: ["body_mist", "hair_mist"] }}
      hide={["size"]}
      searchParams={await searchParams}
      basePath="/body-mists"
    />
  );
}
