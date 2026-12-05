import type { Metadata } from "next";
import Image from "next/image";
import { ProductPhoto } from "@/components/product/product-photo";
import { AddBundleButton } from "@/components/product/add-bundle";
import { getBundles } from "@/lib/data/bundles";
import { getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import attar from "@/public/images/about/attar.jpg";
import { PickFive, type Sample } from "./pick-five";

export const metadata: Metadata = {
  title: "Discovery sets",
  description: "Small 2 ml vials, one perfume a day. When you choose your full bottle, the set price comes off it.",
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const word = (n: number) => WORDS[n] ?? String(n);

/** "Smoked Agarwood" + "07"; "Tom Ford" + "Oud Wood". */
function nameParts(p: ProductView) {
  if (p.shelf === "own") return { lead: p.name, rest: p.number };
  return { lead: p.brandName, rest: p.displayName.split(" | ")[0] };
}

function Line({ p, onInk }: { p: ProductView; onInk?: boolean }) {
  const n = nameParts(p);
  return (
    <li className={cn("border-b py-2.5 text-[13px] font-light tracking-[0.02em] uppercase", onInk ? "border-white/20" : "border-line")}>
      <b className="font-bold">{n.lead}</b>{n.rest && <> | {n.rest}</>}
    </li>
  );
}

function Thumbs({ items }: { items: (ProductView | undefined)[] }) {
  return (
    <div className="flex">
      {items.slice(0, 4).map((p, n) => (
        <div key={p?.id ?? n} className="relative h-[120px] flex-1 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:h-[220px]">
          {p?.image && <ProductPhoto src={p.image.url} alt="" fill sizes="(min-width: 1024px) 160px, 25vw" className={p.image.url.startsWith("/") ? "object-cover" : "object-contain p-4 mix-blend-multiply"} />}
        </div>
      ))}
    </div>
  );
}

/** Discovery sets (Figma 263:1230 / 264:1243): hero, two ways to try, pick your five, how a set works. */
export default async function DiscoveryPage() {
  const [sets, products, settings] = await Promise.all([getBundles(), getCatalogue(), getSettings()]);
  const house = sets.find((s) => s.kind === "discovery_fixed");
  const pick = sets.find((s) => s.kind === "discovery_pick");
  const days = settings.discovery_credit?.window_days ?? 60;
  const vialMl = house?.vialMl ?? pick?.vialMl ?? settings.samples?.size_ml ?? 2;

  // Every sample on the shelf in stock: ours first (in house-set order), then designer A to Z.
  const houseOrder = house?.items.map((i) => i.product.id) ?? [];
  const rank = (p: ProductView) => (p.shelf === "own" && houseOrder.includes(p.id) ? houseOrder.indexOf(p.id) : 99);
  const samples: (Sample & { product: ProductView })[] = products
    .flatMap((p) =>
      p.variants
        .filter((v) => v.isSample && v.stock !== "sold_out")
        .map((v) => ({ id: v.id, ...nameParts(p), family: p.family, own: p.shelf === "own", image: p.image?.url ?? null, ml: v.sizeMl ?? vialMl, product: p })),
    )
    .sort((a, b) => Number(b.own) - Number(a.own) || rank(a.product) - rank(b.product) || a.lead.localeCompare(b.lead));
  const ownSamples = samples.filter((s) => s.own);
  const designerSamples = samples.filter((s) => !s.own);
  // The pick card shows a mix: designer, ours, designer, designer.
  const mix = [designerSamples[0], ownSamples[0], designerSamples[1], designerSamples[2] ?? ownSamples[1]].filter(Boolean).map((s) => s!.product);
  const houseItems = house?.items.map((i) => i.product) ?? [];
  const houseMore = house?.vials ? house.vials - houseItems.length : 0;
  const counts = [...new Set([house?.vials, pick?.vials].filter((n): n is number => !!n))].sort((a, b) => b - a);
  const credit = house ? house.creditNgn ?? house.price : null;

  return (
    <>
      {/* 01 Hero (263:1248 / 264:1254) */}
      <section className="flex flex-col lg:flex-row">
        <div className="relative h-[300px] lg:aspect-square lg:h-auto lg:w-1/2">
          <Image src={attar} alt="A 2 ml vial of perfume oil in the sun" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" placeholder="blur" />
        </div>
        <div className="flex flex-col justify-center gap-4 bg-peach px-4 pt-7 pb-9 lg:w-1/2 lg:gap-6 lg:py-16 lg:pr-12 lg:pl-20">
          <p className={EYEBROW}>Discovery sets</p>
          <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[52px]">Perfume discovery sets: try on skin, then buy the bottle</h1>
          <p className="text-[15px] leading-[1.55] lg:text-[17px]">
            Small {vialMl} ml vials, one perfume a day. When you choose your full bottle, the set price comes off it.
          </p>
          <div className="flex flex-col gap-5 pt-1 lg:flex-row lg:items-center lg:gap-7 lg:pt-2">
            {house && (
              <AddBundleButton
                slug={house.slug}
                label={house.soldOut ? "House set sold out" : `Order the house set${house.price ? ` · ${naira(house.price)}` : ""}`}
                disabled={house.soldOut}
                name={house.name}
                className="w-full lg:w-auto"
                buttonClassName="w-full lg:w-auto"
              />
            )}
            {pick && <a href="#pick" className={cn(LINK, "self-start lg:self-auto")}>{pick.name}</a>}
          </div>
          <dl className="mt-2 hidden grid-cols-3 border-t border-ink pt-6 lg:grid">
            {[
              [`${vialMl} ml`, "in every vial"],
              counts.length ? [counts.join(" or "), "perfumes a set"] : null,
              credit ? [naira(credit), "off your first bottle"] : null,
            ]
              .filter((f): f is string[] => !!f)
              .map(([n, t]) => (
                <div key={t} className="flex flex-col-reverse gap-1">
                  <dt className="text-[11px] font-medium tracking-[0.04em] uppercase">{t}</dt>
                  <dd className="text-[32px] font-light">{n}</dd>
                </div>
              ))}
          </dl>
        </div>
      </section>

      {/* 02 Two ways to try (263:1268 / 264:1262) */}
      <section aria-labelledby="ways-title" className="flex flex-col gap-4 px-4 py-11 lg:gap-10 lg:px-12 lg:py-24">
        <h2 id="ways-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">Two ways to try</h2>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          {house && (
            <article className="flex flex-col bg-panel">
              <Thumbs items={houseItems} />
              <div className="flex flex-1 flex-col gap-2.5 px-4 pt-[18px] pb-5 lg:gap-4 lg:px-8 lg:pt-8 lg:pb-9">
                <h3 className="flex items-baseline justify-between gap-4 font-light">
                  <span className="text-[22px] uppercase lg:text-[28px]">{house.name}</span>
                  {house.price != null && <span className="tabular text-[18px] lg:text-[22px]">{naira(house.price)}</span>}
                </h3>
                <p className="text-[14px] leading-[1.55] text-soft lg:text-[15px]">
                  {word(house.vials ?? houseItems.length)} of our own perfumes in {vialMl} ml vials. Wear each one for a day.
                </p>
                <ul className="hidden lg:block">
                  {houseItems.map((p) => <Line key={p.id} p={p} />)}
                  {houseMore > 0 && <li className="border-b border-line py-2.5 text-[13px] text-soft">Plus {word(houseMore).toLowerCase()} more from the current harvest</li>}
                </ul>
                <div className="mt-auto pt-2.5 lg:pt-4">
                  <AddBundleButton slug={house.slug} label={house.soldOut ? "Sold out" : "Order the house set"} disabled={house.soldOut} name={house.name} buttonClassName="w-full lg:w-auto" />
                </div>
              </div>
            </article>
          )}
          {pick && (
            <article className="flex flex-col bg-ink text-on-ink">
              <Thumbs items={mix} />
              <div className="flex flex-1 flex-col gap-2.5 px-4 pt-[18px] pb-5 lg:gap-4 lg:px-8 lg:pt-8 lg:pb-9">
                <h3 className="flex items-baseline justify-between gap-4 font-light">
                  <span className="text-[22px] uppercase lg:text-[28px]">{pick.name}</span>
                  {pick.price != null && <span className="tabular text-[18px] lg:text-[22px]">{naira(pick.price)}</span>}
                </h3>
                <p className="text-[14px] leading-[1.55] text-[#d8d2c8] lg:text-[15px]">
                  Any {word(pick.vials ?? 5).toLowerCase()} perfumes from our shelves, ours or designer. Good for comparing a brand you know with one of ours.
                </p>
                <ul className="hidden lg:block">
                  {mix.slice(0, 3).map((p) => <Line key={p.id} p={p} onInk />)}
                  {(pick.vials ?? 5) > 3 && <li className="border-b border-white/20 py-2.5 text-[13px] text-[#d8d2c8]">{word((pick.vials ?? 5) - 3)} more of your choice</li>}
                </ul>
                <div className="mt-auto pt-2.5 lg:pt-4">
                  <a href="#pick" className="flex h-[52px] items-center justify-center bg-canvas px-7 text-btn-lg text-ink hover:bg-panel lg:inline-flex">Start picking</a>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* 03 Pick your five (263:1319 / 264:1290) */}
      {pick && (
        <section id="pick" aria-labelledby="pick-title" className="flex scroll-mt-24 flex-col gap-4 bg-panel px-4 pt-10 lg:gap-8 lg:px-12 lg:py-24">
          <div className="relative flex flex-col gap-4">
            <h2 id="pick-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">Pick your {word(pick.vials ?? 5).toLowerCase()}</h2>
            <PickFive slug={pick.slug} need={pick.vials ?? 5} price={pick.price} samples={samples.map(({ id, lead, rest, family, own, image, ml }) => ({ id, lead, rest, family, own, image, ml }))} />
          </div>
        </section>
      )}

      {/* 04 How a set works (263:1436 / 264:1379) */}
      <section aria-labelledby="how-title" className="flex flex-col gap-5 bg-ink px-4 py-10 text-on-ink lg:gap-12 lg:px-12 lg:py-24">
        <p className={cn(EYEBROW, "text-[#e2b38a]")}>How a set works</p>
        <h2 id="how-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[44px]">One vial a day, then the bottle</h2>
        <ol className="flex flex-col gap-5 lg:flex-row lg:gap-12">
          {[
            ["Wear one a day", "Spray on your wrist in the morning and notice it again at lunch and in the evening."],
            ["Keep the one you reach for", "By the end of the set there is usually one you missed on the days you wore something else."],
            ["The set price comes off", `Your set comes with a code. Use it on your first full bottle within ${days} days and what you paid for the set comes off.`],
          ].map(([t, d], n) => (
            <li key={t} className="flex flex-1 gap-4 border-t border-white/20 pt-4 lg:flex-col lg:gap-3.5 lg:pt-5">
              <span className="text-[26px] leading-none font-light text-[#e2b38a] lg:text-[40px]">0{n + 1}</span>
              <span className="flex flex-col gap-1.5 lg:gap-3.5">
                <span className="text-[15px] font-medium tracking-[0.02em] uppercase lg:text-[18px]">{t}</span>
                <span className="text-[14px] leading-[1.55] text-[#d8d2c8] lg:text-[15px]">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
