"use client";

import { useState, useTransition } from "react";
import { addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { cn } from "@/lib/utils";

/** Row buy button (Figma 275:1601 / phone "+" 276:1578): outlined "Add to bag" on desktop, a 40 px "+" on the phone. */
export function RankAdd({ variantId, name }: { variantId: string | null; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const soldOut = !variantId;
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        disabled={pending || soldOut}
        aria-label={soldOut ? `${name} is sold out` : `Add ${name} to bag`}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await addToBag({ variantId: variantId! });
            if (res.ok) openBag(name);
            else setError(res.message);
          })
        }
        className={cn(
          "flex size-10 items-center justify-center border border-ink text-ink transition-colors hover:bg-ink hover:text-on-ink disabled:opacity-50 lg:h-11 lg:w-auto lg:px-5",
          soldOut && "hover:bg-transparent hover:text-ink",
        )}
      >
        <span aria-hidden className="text-[22px] leading-none font-light lg:hidden">{soldOut ? "–" : "+"}</span>
        <span className="hidden text-[12px] font-medium tracking-[0.08em] uppercase lg:inline">{pending ? "Adding…" : soldOut ? "Sold out" : "Add to bag"}</span>
      </button>
      {error && <p role="alert" className="absolute top-full right-0 mt-1 w-48 text-right text-[12px] text-berry">{error}</p>}
    </div>
  );
}
