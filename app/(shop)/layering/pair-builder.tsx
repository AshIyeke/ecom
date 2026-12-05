"use client";

import { useState } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import { AddBundleButton } from "@/components/product/add-bundle";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PairOption = { variantId: string; name: string; number: string | null; sub: string; price: number; image: string | null; soldOut: boolean };

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";

function Name({ o }: { o: PairOption }) {
  return <><b className="font-bold">{o.name}</b>{o.number && <> | {o.number}</>}</>;
}

function Thumb({ o, className }: { o: PairOption; className?: string }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]", className)}>
      {o.image && <ProductPhoto src={o.image} alt="" fill sizes="220px" className={o.image.startsWith("/") ? "object-cover" : "object-contain p-1.5 mix-blend-multiply"} />}
    </span>
  );
}

/**
 * Make your own pair (Figma 259:1313, phone 260:1301 + pair bar 260:1347): one body mist and one of our perfumes,
 * with the layering discount. Added to the bag as the `your-own-pair` set, priced by quote_cart.
 */
export function PairBuilder({ mists, perfumes, pct }: { mists: PairOption[]; perfumes: PairOption[]; pct: number }) {
  const first = (l: PairOption[]) => l.find((o) => !o.soldOut) ?? null;
  const [mist, setMist] = useState(first(mists));
  const [perfume, setPerfume] = useState(first(perfumes));
  const list = (mist?.price ?? 0) + (perfume?.price ?? 0);
  const price = Math.round(list * (1 - pct / 100));
  const ready = !!mist && !!perfume;

  const group = (title: string, name: string, options: PairOption[], value: PairOption | null, set: (o: PairOption) => void) => (
    <fieldset className="flex min-w-0 flex-col">
      <legend className={cn(EYEBROW, "w-full border-b border-ink pb-3.5")}>{title}</legend>
      {options.map((o) => (
        <label key={o.variantId} className={cn("flex cursor-pointer items-center gap-3 border-b border-line py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-caramel lg:gap-4 lg:py-3", o.soldOut && "cursor-not-allowed text-soft")}>
          <input type="radio" name={name} className="sr-only" checked={value?.variantId === o.variantId} disabled={o.soldOut} onChange={() => set(o)} />
          <span aria-hidden className="flex size-[18px] shrink-0 items-center justify-center rounded-full border border-ink">
            {value?.variantId === o.variantId && <span className="size-2.5 rounded-full bg-ink" />}
          </span>
          <Thumb o={o} className="size-13 lg:size-16" />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-[14px] font-light tracking-[0.02em] uppercase"><Name o={o} /></span>
            <span className="text-[13px] text-soft">
              <span className="hidden lg:inline">{o.sub}</span>
              <span className="lg:hidden">{o.soldOut ? "Sold out" : naira(o.price)}</span>
              {o.soldOut && <span className="hidden lg:inline"> · Sold out</span>}
            </span>
          </span>
          <span className="tabular hidden text-[14px] lg:block">{naira(o.price)}</span>
        </label>
      ))}
    </fieldset>
  );

  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:gap-12">
      <div className="flex flex-1 flex-col gap-5 lg:gap-10">
        {group("1 · Choose a body mist", "pair-mist", mists, mist, setMist)}
        {group("2 · Choose one of our perfumes", "pair-perfume", perfumes, perfume, setPerfume)}
      </div>

      {/* Desktop: Your pair panel. Phone: the pair bar under the lists. */}
      <div className="-mx-4 flex flex-col gap-4 border-t border-line px-4 pt-4 lg:mx-0 lg:w-[440px] lg:shrink-0 lg:self-start lg:border-0 lg:bg-panel lg:p-8">
        <p className={cn(EYEBROW, "hidden lg:block")}>Your pair</p>
        {ready && (
          <div className="hidden gap-2 lg:flex">
            <Thumb o={mist} className="h-46 flex-1" />
            <Thumb o={perfume} className="h-46 flex-1" />
          </div>
        )}
        <dl className="hidden flex-col gap-4 text-[14px] lg:flex">
          {mist && <div className="flex justify-between gap-4 border-b border-line pb-2.5"><dt>{mist.name}{mist.number && ` | ${mist.number}`}</dt><dd className="tabular">{naira(mist.price)}</dd></div>}
          {perfume && <div className="flex justify-between gap-4 border-b border-line pb-2.5"><dt>{perfume.name}{perfume.number && ` | ${perfume.number}`}</dt><dd className="tabular">{naira(perfume.price)}</dd></div>}
          {ready && <div className="flex justify-between gap-4 border-b border-line pb-2.5"><dt>Layering pair, {pct}% off</dt><dd className="tabular">−{naira(list - price)}</dd></div>}
        </dl>
        <div className="flex items-baseline justify-between gap-4" aria-live="polite">
          <span className="text-[14px] font-medium tracking-[0.03em] uppercase">
            <span className="hidden lg:inline">Pair price</span>
            <span className="normal-case tracking-normal lg:hidden">Your pair, {pct}% off</span>
          </span>
          {ready ? (
            <span className="flex items-baseline gap-2">
              <s className="tabular text-[14px] text-soft lg:hidden">{naira(list)}</s>
              <span className="tabular text-[24px] font-light">{naira(price)}</span>
            </span>
          ) : (
            <span className="text-[14px] text-soft">Choose one of each</span>
          )}
        </div>
        <AddBundleButton
          slug="your-own-pair"
          variantIds={ready ? [mist.variantId, perfume.variantId] : undefined}
          disabled={!ready}
          label="Add the pair to bag"
          name="Your layering pair"
          block
        />
        <p className="-mt-2 hidden text-[13px] text-soft lg:block">Two free samples still come with the order.</p>
      </div>
    </div>
  );
}
