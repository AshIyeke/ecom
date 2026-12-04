"use client";

import { useState, useTransition } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import { setFreeSamples } from "@/lib/actions/bag";
import { cn } from "@/lib/utils";

type Choice = { productId: string; name: string; family: string | null; gem: string | null; image: string | null };

const WORDS = ["no", "one", "two", "three", "four", "five", "six"];

/** "Your two free samples" (Figma 194:457): tiles with thumb, name and a square check. Saved as you tap. */
export function SamplePicker({ choices, selected: initial, max }: { choices: Choice[]; selected: string[]; max: number }) {
  const [selected, setSelected] = useState(initial);
  const [pending, start] = useTransition();
  if (!choices.length || max === 0) return null;
  const n = WORDS[max] ?? String(max);

  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : selected.length < max ? [...selected, id] : [...selected.slice(1), id];
    setSelected(next);
    start(async () => {
      await setFreeSamples(next);
    });
  };

  return (
    <section className="flex flex-col gap-3 border-b border-line py-5 lg:gap-4 lg:py-8" aria-busy={pending} aria-labelledby="samples-title">
      <h2 id="samples-title" className="text-[14px] font-medium tracking-[0.04em] uppercase">Your {n} free samples</h2>
      <p className="text-[14px] text-soft">
        Pick {n} from our own perfumes. 2 ml each, packed with your order.
        <span className="sr-only" aria-live="polite"> {selected.length} of {max} chosen.</span>
      </p>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {choices.map((c) => {
          const on = selected.includes(c.productId);
          const [lead, ...rest] = c.name.split(" | ");
          return (
            <li key={c.productId}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(c.productId)}
                className={cn("flex w-full items-center gap-3 bg-canvas py-2 pr-4 pl-2 text-left", on ? "border-[1.5px] border-ink" : "border border-ink")}
              >
                <span className="relative h-10 w-8 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]">
                  {c.image && <ProductPhoto src={c.image} alt="" fill sizes="32px" className="object-cover" />}
                </span>
                <span className="flex-1 text-[12px] font-light tracking-[0.03em] uppercase">
                  <span className="font-semibold">{lead}</span>
                  {rest.length ? ` | ${rest.join(" | ")}` : ""}
                </span>
                <span aria-hidden className={cn("size-4 shrink-0 border border-ink", on && "bg-ink")} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
