"use client";

import { useState, useTransition } from "react";
import { addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { BTN_OUTLINE } from "@/components/content/questions";
import { cn } from "@/lib/utils";

/** "Add Vanilla | 28 · ₦38,000" when the other half of a set is sold out (Figma 306:1559, Set sold out). */
export function AddOne({ variantId, label, name }: { variantId: string; label: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        className={cn(BTN_OUTLINE, "w-full disabled:opacity-60 lg:w-auto")}
        onClick={() =>
          start(async () => {
            const r = await addToBag({ variantId });
            if (r.ok) {
              setError(null);
              openBag(name);
            } else setError(r.message);
          })
        }
      >
        {pending ? "Adding…" : label}
      </button>
      <p aria-live="polite" className="text-[13px] text-berry">{error ?? ""}</p>
    </div>
  );
}
