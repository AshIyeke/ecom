"use client";

import { useState } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import { AddBundleButton } from "@/components/product/add-bundle";
import { Gem } from "@/components/ui/gem";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Sample = {
  id: string;
  /** Bold lead ("Smoked Agarwood", "Tom Ford") and the rest ("07", "Oud Wood"). */
  lead: string;
  rest: string | null;
  family: { name: string; gem: string } | null;
  own: boolean;
  image: string | null;
  ml: number;
};

type Tab = "all" | "own" | "designer";

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";

function Name({ s }: { s: Sample }) {
  return <><b className="font-bold">{s.lead}</b>{s.rest && <> | {s.rest}</>}</>;
}

function Photo({ s, sizes, className }: { s: Sample; sizes: string; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]", className)}>
      {s.image && <ProductPhoto src={s.image} alt="" fill sizes={sizes} className={s.image.startsWith("/") ? "object-cover" : "object-contain p-4 mix-blend-multiply"} />}
    </span>
  );
}

/**
 * Pick your five (Figma 263:1319, phone 264:1290 + set bar 264:1367): sample tiles with shelf tabs,
 * the Your five panel on desktop and a sticky set bar on the phone. Added as the pick-five set.
 */
export function PickFive({ slug, need, price, samples }: { slug: string; need: number; price: number | null; samples: Sample[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>("all");
  const full = picked.length === need;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < need ? [...p, id] : p));
  const chosen = picked.map((id) => samples.find((s) => s.id === id)).filter((s): s is Sample => !!s);
  const own = samples.filter((s) => s.own).length;
  const tabs: [Tab, string, number][] = [["all", "All", samples.length], ["own", "Our own", own], ["designer", "Designer", samples.length - own]];
  const shown = samples.filter((s) => tab === "all" || (tab === "own") === s.own);
  const left = need - picked.length;
  const add = (
    <AddBundleButton
      slug={slug}
      variantIds={full ? picked : undefined}
      disabled={!full}
      label={full ? `Add my ${need} to bag` : `Choose ${left} more`}
      name="Pick your own five"
      block
    />
  );
  const slots = (h: string) => (
    <div className="flex gap-1.5 lg:gap-2">
      {Array.from({ length: need }, (_, n) => chosen[n]).map((s, n) =>
        s ? <Photo key={s.id} s={s} sizes="80px" className={cn("flex-1", h)} /> : <span key={`empty-${n}`} className={cn("flex-1 border border-dashed border-ink", h)} />,
      )}
    </div>
  );

  if (samples.length < need) {
    return <p className="text-body text-soft">Not enough samples on the shelf right now. Check back soon.</p>;
  }

  return (
    <>
      <div role="tablist" aria-label="Shelf" className="flex gap-5 lg:absolute lg:top-0 lg:right-0 lg:gap-6">
        {tabs.map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn("pb-1.5 text-[11px] font-medium tracking-[0.04em] uppercase lg:text-[12px]", tab === id ? "border-b-2 border-ink" : "text-soft hover:text-ink")}
          >
            {label} {n}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        <ul className="grid flex-1 grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4" aria-label="Samples">
          {shown.map((s) => {
            const on = picked.includes(s.id);
            const blocked = !on && full;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  aria-disabled={blocked || undefined}
                  onClick={() => !blocked && toggle(s.id)}
                  className={cn(
                    "flex h-full w-full flex-col bg-canvas text-left",
                    on ? "border-2 border-ink" : "border border-line p-px hover:border-soft",
                    blocked && "cursor-not-allowed opacity-50 hover:border-line",
                  )}
                >
                  <Photo s={s} sizes="(min-width: 1024px) 216px, 50vw" className="h-[150px] w-full lg:h-[220px]" />
                  <span className="flex flex-col gap-2 px-3 pt-3 pb-3.5 lg:px-3.5 lg:pt-3.5 lg:pb-4">
                    <span className="flex items-center gap-2">
                      {s.family && <Gem color={s.family.gem} />}
                      <span className="flex-1 text-[10px] font-medium tracking-[0.03em] text-soft uppercase">{s.family?.name}</span>
                      <span aria-hidden className={cn("flex size-4 shrink-0 items-center justify-center border border-ink lg:size-[18px]", on && "bg-ink")}>
                        {on && (
                          <svg viewBox="0 0 12 12" className="size-2.5 text-on-ink" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <path d="M2.5 6.2 5 8.5l4.5-5" />
                          </svg>
                        )}
                      </span>
                    </span>
                    <span className="text-[12px] font-light tracking-[0.02em] uppercase"><Name s={s} /></span>
                    <span className="hidden text-[12px] text-soft lg:block">{s.own ? "Our own" : "Designer"} · {s.ml} ml</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Desktop: Your five panel */}
        <div className="hidden w-[400px] shrink-0 flex-col gap-[18px] self-start border border-line bg-canvas p-7 lg:sticky lg:top-24 lg:flex">
          <div className="flex items-center justify-between">
            <p className={EYEBROW}>Your five</p>
            <p className="text-[13px] text-soft" aria-live="polite">{picked.length} of {need} chosen</p>
          </div>
          {slots("h-[60px]")}
          <ul>
            {Array.from({ length: need }, (_, n) => chosen[n]).map((s, n) =>
              s ? (
                <li key={s.id} className="flex items-center justify-between gap-4 border-b border-line py-2.5">
                  <span className="truncate text-[12px] font-light tracking-[0.02em] uppercase"><Name s={s} /></span>
                  <button type="button" onClick={() => toggle(s.id)} className="shrink-0 text-[11px] font-medium tracking-[0.03em] text-soft uppercase underline underline-offset-2 hover:text-ink">
                    Remove<span className="sr-only"> {s.lead} {s.rest}</span>
                  </button>
                </li>
              ) : (
                <li key={`empty-${n}`} className="border-b border-line py-2.5 text-[12px] text-soft">Choose a perfume</li>
              ),
            )}
          </ul>
          {price != null && (
            <p className="flex items-baseline justify-between">
              <span className="text-[13px] font-medium tracking-[0.03em] uppercase">Set price</span>
              <span className="tabular text-[22px] font-light">{naira(price)}</span>
            </p>
          )}
          {add}
          {price != null && <p className="-mt-1 text-[13px] text-soft">The {naira(price)} comes off your first full bottle.</p>}
        </div>
      </div>

      {/* Phone: set bar */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t border-line bg-canvas px-4 pt-3.5 pb-4 lg:hidden">
        <p className="flex items-baseline justify-between">
          <span className="text-[13px]" aria-live="polite">{picked.length} of {need} chosen</span>
          {price != null && <span className="tabular text-[15px]">{naira(price)}</span>}
        </p>
        {slots("h-10")}
        {add}
      </div>
    </>
  );
}
