"use client";

import { useState, useTransition } from "react";
import { setFreeSamples } from "@/lib/actions/bag";
import { cn } from "@/lib/utils";

type Choice = { productId: string; name: string; family: string | null; gem: string | null };

/** Pick N free 2 ml samples of our own perfumes. Saved to the bag as you tap. */
export function SamplePicker({ choices, selected: initial, max }: { choices: Choice[]; selected: string[]; max: number }) {
  const [selected, setSelected] = useState(initial);
  const [pending, start] = useTransition();
  if (!choices.length || max === 0) return null;

  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : selected.length < max ? [...selected, id] : [...selected.slice(1), id];
    setSelected(next);
    start(async () => {
      await setFreeSamples(next);
    });
  };

  return (
    <section className="mt-10 border border-line p-5 lg:p-6" aria-busy={pending}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-btn-lg">Your {max} free samples</h2>
        <span className="tabular text-meta font-normal text-soft">{selected.length} of {max} chosen</span>
      </div>
      <p className="mt-2 text-body text-soft">2 ml of our own perfumes, packed with your order.</p>
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {choices.map((c) => {
          const on = selected.includes(c.productId);
          return (
            <li key={c.productId}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(c.productId)}
                className={cn("flex w-full items-center gap-3 border px-4 py-3 text-left transition-colors", on ? "border-ink bg-panel" : "border-line hover:border-soft")}
              >
                {c.gem && <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: c.gem }} />}
                <span className="flex-1 text-body">{c.name}</span>
                <span className="text-meta">{on ? "Chosen" : "Choose"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
