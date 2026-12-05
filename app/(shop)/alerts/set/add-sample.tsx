"use client";

import { useState, useTransition } from "react";
import { addToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { cardButton } from "@/components/content/numbered-cards";

/** "Add the sample" on the first (ink) While you wait card: adds the vial and opens the bag drawer. */
export function AddSample({ variantId, name }: { variantId: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        className={cardButton(true)}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await addToBag({ variantId });
            if (res.ok) openBag(name);
            else setError(res.message);
          })
        }
      >
        {pending ? "Adding…" : "Add the sample"}
      </button>
      {error && <p role="alert" className="text-[13px] text-[#ffb3a7]">{error}</p>}
    </div>
  );
}
