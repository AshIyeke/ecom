import type { Metadata } from "next";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { AddBundleButton } from "@/components/product/add-bundle";
import { getBundles, type BundleItem } from "@/lib/data/bundles";
import { getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PairBuilder, type PairOption } from "./pair-builder";

export const metadata: Metadata = {
  title: "Layering sets",
  description: "A body mist underneath, one of our own perfumes on top. Buy the two together and pay less.",
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

/** "Kayali Vanilla" + "28", "Smoked Agarwood" + "07". */
function parts(p: ProductView) {
  if (p.shelf === "own") return { name: p.name, number: p.number };
  const [base, number] = p.displayName.split(" | ");
  return { name: `${p.brandName} ${base}`, number: number ?? null };
}

function Name({ p }: { p: ProductView }) {
  const n = parts(p);
  return <><b className="font-bold">{n.name}</b>{n.number && <> | {n.number}</>}</>;
}

function Photo({ i, sizes, priority, className }: { i: BundleItem | undefined; sizes: string; priority?: boolean; className?: string }) {
  const img = i?.product.image;
  return (
    <div className={cn("relative aspect-square flex-1 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]", className)}>
      {img && <ProductPhoto src={img.url} alt="" fill priority={priority} sizes={sizes} className={img.url.startsWith("/") ? "object-cover" : "object-contain p-8 mix-blend-multiply"} />}
    </div>
  );
}

/** One full-size, in-stock size to offer in the builder (the cheapest). */
function option(p: ProductView, sub: string): PairOption | null {
  const sizes = p.variants.filter((v) => !v.isSample);
  const v = sizes.find((x) => x.stock !== "sold_out") ?? sizes[0];
  if (!v) return null;
  const n = parts(p);
  return { variantId: v.id, name: n.name, number: n.number, sub: `${sub} · ${sizeLabel(v.sizeMl)}`, price: v.price, image: p.image?.url ?? null, soldOut: v.stock === "sold_out" };
}

/** Layering sets (Figma 259:1175 / 260:1188): hero, four sets, how to wear a set, make your own pair. */
export default async function LayeringPage() {
  const [sets, products, settings] = await Promise.all([getBundles("layering"), getCatalogue(), getSettings()]);
  const pct = Math.round((settings.layering?.discount ?? 0.1) * 100);
  const lead = sets[0];
  const leadMist = lead?.items.find((i) => i.role === "mist");
  const leadPerfume = lead?.items.find((i) => i.role === "perfume");

  // The builder offers the mists the sets use and every one of our own perfumes.
  const mistIds = new Set(sets.flatMap((s) => s.items.filter((i) => i.role === "mist" || i.role === "alternate_mist").map((i) => i.product.id)));
  const mists = products
    .filter((p) => p.type === "body_mist" && (mistIds.size === 0 || mistIds.has(p.id)))
    .map((p) => option(p, p.family?.name ?? "Body mist"))
    .filter((o): o is PairOption => !!o);
  const perfumes = products
    .filter((p) => p.shelf === "own" && p.type === "perfume")
    .map((p) => option(p, p.family?.name ?? "Our perfume"))
    .filter((o): o is PairOption => !!o);
  const countWord = (n: number) => ["No", "One", "Two", "Three", "Four", "Five", "Six"][n] ?? String(n);

  return (
    <>
      {/* 01 Hero (259:1193 / 260:1199) */}
      <section className="flex flex-col lg:flex-row">
        <div className="flex lg:order-last lg:w-1/2">
          <Photo i={leadMist} sizes="(min-width: 1024px) 25vw, 50vw" priority className="aspect-[195/300] lg:aspect-auto lg:min-h-[720px]" />
          <Photo i={leadPerfume} sizes="(min-width: 1024px) 25vw, 50vw" priority className="aspect-[195/300] lg:aspect-auto lg:min-h-[720px]" />
        </div>
        <div className="flex flex-col justify-center gap-4 bg-peach px-4 pt-7 pb-9 lg:w-1/2 lg:gap-6 lg:py-16 lg:pr-20 lg:pl-12">
          <p className={EYEBROW}>Layering sets</p>
          <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[56px]">Perfume layering sets, {pct}% off as a pair</h1>
          <p className="text-[15px] leading-[1.55] lg:text-[17px]">
            A body mist underneath, one of our own perfumes on top. The mist softens the perfume and helps it last. Buy the two together and pay {pct}% less.
          </p>
          <div className="flex flex-col gap-5 pt-1 sm:flex-row sm:items-center sm:gap-7 lg:pt-2">
            <a href="#sets" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Shop the sets</a>
            <a href="#make-your-own" className={cn(LINK, "self-start sm:self-auto")}>Make your own pair</a>
          </div>
          <dl className="mt-2 hidden grid-cols-3 border-t border-ink pt-6 lg:grid">
            {[[`${pct}%`, "off any pair"], [mists.length, mists.length === 1 ? "body mist" : "body mists"], [perfumes.length, "of our perfumes"]].map(([n, t]) => (
              <div key={String(t)} className="flex flex-col-reverse gap-1">
                <dt className="text-[11px] font-medium tracking-[0.04em] uppercase">{t}</dt>
                <dd className="text-[32px] font-light">{n}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 02 The sets (259:1214) */}
      <section id="sets" aria-labelledby="sets-title" className="flex scroll-mt-24 flex-col gap-4 px-4 py-11 lg:gap-10 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="sets-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">{countWord(sets.length)} {sets.length === 1 ? "set" : "sets"} to start with</h2>
          <p className="hidden text-[15px] text-soft lg:block">Each set is one body mist and one of our own perfumes.</p>
        </div>
        <ul className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          {sets.map((s) => {
            const mist = s.items.find((i) => i.role === "mist");
            const perfume = s.items.find((i) => i.role === "perfume");
            return (
              <li key={s.slug} className="flex min-w-0 flex-col border border-line">
                <Link href={`/layering/${s.slug}`} tabIndex={-1} aria-hidden className="flex">
                  <Photo i={mist} sizes="(min-width: 1024px) 25vw, 50vw" />
                  <Photo i={perfume} sizes="(min-width: 1024px) 25vw, 50vw" />
                </Link>
                <div className="flex flex-col gap-3 px-4 pt-[18px] pb-4 lg:gap-3.5 lg:px-7 lg:pt-6 lg:pb-7">
                  <h3 className="text-[18px] leading-[1.05] font-light uppercase lg:text-[24px]">
                    <Link href={`/layering/${s.slug}`} className="hover:underline">{s.name}</Link>
                  </h3>
                  {[mist, perfume].map((i) => i && (
                    <p key={i.variant.id} className="flex justify-between gap-4 border-b border-line pb-2.5 text-[13px]">
                      <span className="min-w-0 font-light tracking-[0.02em] uppercase"><Name p={i.product} /></span>
                      <span className="tabular shrink-0 text-soft">
                        <span className="hidden lg:inline">{i.role === "mist" ? "Body mist " : ""}{sizeLabel(i.variant.sizeMl)} · </span>
                        {naira(i.variant.price)}
                      </span>
                    </p>
                  ))}
                  <div className="flex items-center justify-between gap-4 pt-1.5">
                    <p className="flex items-baseline gap-2.5 lg:gap-3">
                      <span className="tabular text-[22px] font-light">{naira(s.price)}</span>
                      {s.listPrice && s.price && s.listPrice > s.price && <s className="tabular text-[15px] text-soft">{naira(s.listPrice)}</s>}
                    </p>
                    <AddBundleButton slug={s.slug} variant="secondary" label={s.soldOut ? "Sold out" : "Add the set"} disabled={s.soldOut} name={s.name} className="shrink-0" buttonClassName="h-11 px-5 text-[12px] lg:h-[52px] lg:px-7 lg:text-[13px]" />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 03 How to wear a set (259:1297) */}
      <section aria-labelledby="how-title" className="flex flex-col gap-5 bg-ink px-4 py-10 text-on-ink lg:gap-12 lg:px-12 lg:py-24">
        <p className={cn(EYEBROW, "text-[#e2b38a]")}>How to wear a set</p>
        <h2 id="how-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[44px]">Mist on skin, perfume on top</h2>
        <ol className="flex flex-col gap-5 lg:flex-row lg:gap-12">
          {[
            ["Mist after your shower", "Spray the body mist all over while your skin is still a little damp. It holds the scent longer."],
            ["Perfume on your pulse points", "Two or three sprays of the perfume on your neck and wrists, over the mist. Do not rub it in."],
            ["Top up the mist later", "The mist is light, so a few sprays in the afternoon bring the pair back without overdoing the perfume."],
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

      {/* 04 Make your own pair (259:1313) */}
      {mists.length > 0 && perfumes.length > 0 && (
        <section id="make-your-own" aria-labelledby="own-title" className="flex scroll-mt-24 flex-col gap-5 px-4 pt-11 pb-6 lg:gap-10 lg:px-12 lg:py-24">
          <h2 id="own-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">Make your own pair</h2>
          <PairBuilder mists={mists} perfumes={perfumes} pct={pct} />
        </section>
      )}
    </>
  );
}
