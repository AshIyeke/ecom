"use client";

import { useState } from "react";
import { AddBundleButton } from "@/components/product/add-bundle";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

type Mist = { id: string; name: string; soldOut: boolean; price: number };

/** Default pair, or the other mist when the first is sold out (same % off). */
export function LayeringChooser({ slug, perfumeId, mist, alt, perfumePrice, perfumeSoldOut, pct }: {
  slug: string; perfumeId: string; mist: Mist; alt: Mist | null; perfumePrice: number; perfumeSoldOut: boolean; pct: number;
}) {
  const [chosen, setChosen] = useState<Mist>(mist.soldOut && alt && !alt.soldOut ? alt : mist);
  const price = Math.round((chosen.price + perfumePrice) * (1 - pct / 100));
  return (
    <div className="mt-6">
      {alt && (
        <fieldset className="mb-6">
          <legend className="text-meta mb-3">Mist</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[mist, alt].map((m) => (
              <label key={m.id} className={cn("relative flex cursor-pointer flex-col gap-1 border px-4 py-3", chosen.id === m.id ? "border-ink" : "border-line hover:border-soft", m.soldOut && "cursor-not-allowed text-soft")}>
                <input type="radio" name="mist" className="sr-only" checked={chosen.id === m.id} disabled={m.soldOut} onChange={() => setChosen(m)} />
                <span className={cn("text-body", m.soldOut && "line-through")}>{m.name}</span>
                <span className="text-meta font-normal text-soft">{m.soldOut ? "Sold out" : m.id === mist.id ? "The pairing we chose" : "Swap in, same discount"}</span>
              </label>
            ))}
          </div>
          {chosen.id !== mist.id && <p className="mt-2 tabular text-meta font-normal text-soft">With this mist: {naira(price)}</p>}
        </fieldset>
      )}
      <AddBundleButton
        slug={slug}
        variantIds={chosen.id === mist.id ? undefined : [chosen.id, perfumeId]}
        disabled={perfumeSoldOut || chosen.soldOut}
        label={perfumeSoldOut || chosen.soldOut ? "Sold out" : "Add the pair to bag"}
        block
      />
    </div>
  );
}
