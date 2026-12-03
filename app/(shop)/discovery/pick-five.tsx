"use client";

import { useState } from "react";
import { AddBundleButton } from "@/components/product/add-bundle";
import { cn } from "@/lib/utils";

type Sample = { id: string; name: string; family: string | null; own: boolean };

export function PickFive({ slug, need, samples }: { slug: string; need: number; samples: Sample[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const full = picked.length === need;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < need ? [...p, id] : p));

  if (samples.length < need) {
    return <p className="mt-6 text-body text-soft">Not enough samples on the shelf right now. Check back soon.</p>;
  }
  return (
    <div className="mt-8">
      <p className="text-meta" aria-live="polite">{picked.length} of {need} chosen</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {samples.map((s) => {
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
                  "relative flex w-full flex-col items-start gap-0.5 border px-4 py-3 text-left transition-colors",
                  on ? "border-ink" : "border-line hover:border-soft",
                  blocked && "cursor-not-allowed opacity-50 hover:border-line",
                )}
              >
                <span className="text-body">{s.name}</span>
                <span className="text-meta font-normal text-soft">{[s.own ? "Our own" : null, s.family].filter(Boolean).join(" · ")}</span>
                {on && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-ink" />}
              </button>
            </li>
          );
        })}
      </ul>
      <AddBundleButton slug={slug} variantIds={picked} disabled={!full} label={full ? "Add my five to bag" : `Choose ${need - picked.length} more`} className="mt-6" />
    </div>
  );
}
