"use client";

import { useState, useTransition } from "react";
import { addBundleToBag, addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { cn } from "@/lib/utils";

/**
 * Gift card buy bar (Figma v6 Product Card 371:675 in 265:1345): "Add to bag" on the left, what it is and the
 * price on the right; fills ink on hover. Adds one size or a whole set, then opens the bag drawer.
 */
export function GiftAdd({ variantId, bundleSlug, name, detail, soldOut }: { variantId?: string; bundleSlug?: string; name: string; detail: string; soldOut?: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const add = () =>
    start(async () => {
      setError(null);
      const res = bundleSlug ? await addBundleToBag({ slug: bundleSlug }) : variantId ? await addToBag({ variantId }) : { ok: false as const, message: "Sold out right now." };
      if (res.ok) openBag(name);
      else setError(res.message);
    });

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={add}
        disabled={pending || soldOut}
        aria-label={soldOut ? `${name} is sold out` : `Add ${name} to bag`}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-3 border border-ink px-4 text-ink transition-colors duration-150 hover:bg-ink hover:text-on-ink disabled:opacity-60",
          soldOut && "hover:bg-transparent hover:text-ink",
        )}
      >
        <span className="text-[12px] leading-none font-medium tracking-[0.08em] uppercase">{pending ? "Adding…" : soldOut ? "Sold out" : "Add to bag"}</span>
        <span className="tabular truncate text-[13px] leading-none font-semibold">{detail}</span>
      </button>
      {error && <p role="alert" className="text-[13px] text-berry">{error}</p>}
    </div>
  );
}
