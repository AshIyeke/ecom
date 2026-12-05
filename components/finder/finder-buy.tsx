"use client";

import { useState, useTransition } from "react";
import { addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Adds one or more sizes to the bag, then opens the bag drawer (Finder results 254:1164, 254:1182, 254:1213). */
export function FinderAdd({
  variantIds,
  name,
  look,
  price,
  className,
  children,
}: {
  variantIds: string[];
  name: string;
  look: "bar" | "outline" | "on-ink";
  price?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const add = () =>
    start(async () => {
      setError(null);
      for (const variantId of variantIds) {
        const res = await addToBag({ variantId });
        if (!res.ok) {
          setError(res.message);
          return;
        }
      }
      openBag(name);
    });

  const cls = {
    bar: "flex h-14 w-full items-center justify-between bg-ink px-6 text-on-ink hover:bg-[#33332f]",
    outline: "flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink",
    "on-ink": "flex h-[52px] items-center justify-center bg-canvas px-7 text-[13px] font-semibold tracking-[0.03em] text-ink uppercase hover:bg-panel",
  }[look];

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <button type="button" onClick={add} disabled={pending} aria-label={look === "bar" ? `Add ${name} to bag` : undefined} className={cn(cls, "disabled:opacity-60")}>
        {look === "bar" ? (
          <>
            <span className="tabular text-[15px] font-medium">{naira(price)}</span>
            <span className="text-[13px] font-medium tracking-[0.03em] uppercase">{pending ? "Adding…" : "Add to bag"}</span>
          </>
        ) : pending ? (
          "Adding…"
        ) : (
          children ?? "Add to bag"
        )}
      </button>
      {error && <p role="alert" className={cn("text-[13px]", look === "on-ink" ? "text-[#f0b8b8]" : "text-berry")}>{error}</p>}
    </div>
  );
}
