"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The card's buy bar (v6/Product Card "Buy"): ADD TO BAG on the left, price on the right,
 * 1 px ink outline that fills ink on card hover. Sold out turns it into "Notify me".
 * Sits above the card's full-size link (relative z-10).
 */
export function QuickAdd({
  variantId,
  price,
  was,
  from = false,
  soldOut,
  href,
  name,
  short = false,
}: {
  variantId: string | null;
  price: number | null;
  was?: number | null;
  from?: boolean;
  soldOut: boolean;
  href: string;
  name: string;
  /** "Add" at every width (small cards). */
  short?: boolean;
}) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const bar =
    "relative z-10 flex h-11 w-full items-center justify-between border border-ink px-2.5 text-ink transition-colors duration-150 group-hover:bg-ink group-hover:text-on-ink md:px-4";
  const label = "text-[11px] leading-none font-medium tracking-[0.08em] uppercase md:text-[12px]";
  const onSale = was !== undefined && was !== null && price !== null && was > price;

  if (soldOut || !variantId) {
    return (
      <Link href={`${href}#notify`} className={bar}>
        <span className={label}>Notify me</span>
        <span className="text-[12px] leading-none font-medium text-current/70 md:text-[13px]">Sold out</span>
      </Link>
    );
  }

  // When a product has several sizes the bar adds the first; "From" tells the shopper there are more.
  return (
    <>
      <button
        type="button"
        disabled={pending}
        aria-label={`Add ${name} to bag`}
        className={cn(bar, "cursor-pointer disabled:opacity-60")}
        onClick={() =>
          start(async () => {
            const r = await addToBag({ variantId, qty: 1 });
            setState(r.ok ? { ok: true, text: `${name} is in your bag.` } : { ok: false, text: r.message });
            if (r.ok) {
              setTimeout(() => setState(null), 2500);
              openBag(name);
            }
          })
        }
      >
        <span className={label}>
          {pending ? "Adding…" : state?.ok ? "Added" : short ? "Add" : <><span className="md:hidden">Add</span><span className="hidden md:inline">Add to bag</span></>}
        </span>
        {price !== null && (
          <span className="tabular flex items-baseline gap-1.5 text-[12px] leading-none font-semibold md:text-[13px]">
            {from && <span className="font-normal opacity-70">From</span>}
            <span className={cn(onSale && "text-berry group-hover:text-on-ink")}>{naira(price)}</span>
            {onSale && <s className="hidden font-normal opacity-60 md:inline">{naira(was)}</s>}
          </span>
        )}
      </button>
      <p aria-live="polite" className={cn("min-h-0 text-meta", state && "mt-2", state?.ok ? "text-sage" : "text-berry")}>
        {state?.text}
        {state?.ok && (
          <Link href="/bag" className="relative z-10 ml-2 text-ink underline underline-offset-2">View bag</Link>
        )}
      </p>
    </>
  );
}
