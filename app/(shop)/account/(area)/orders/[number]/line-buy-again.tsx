"use client";

import { useState, useTransition } from "react";
import { addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";

/** "Buy again" under one line of an order: adds that size to the bag and opens the drawer. */
export function LineBuyAgain({ variantId, name }: { variantId: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-start lg:items-end">
      <button
        type="button"
        disabled={pending}
        aria-label={`Buy ${name} again`}
        onClick={() =>
          start(async () => {
            const r = await addToBag({ variantId, qty: 1 });
            if (r.ok) {
              setError(null);
              openBag(name);
            } else setError(r.message);
          })
        }
        className="text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft disabled:opacity-60"
      >
        {pending ? "Adding…" : "Buy again"}
      </button>
      {error && <span role="alert" className="mt-1 text-[12px] text-berry">{error}</span>}
    </span>
  );
}
