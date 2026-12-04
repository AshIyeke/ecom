"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { addToBag } from "@/lib/actions/bag";
import { cancelAlert, removeFromWishlist } from "@/lib/actions/account";
import { openBag } from "@/components/bag/bag-drawer";
import { cn } from "@/lib/utils";

/** "×" on a saved card (Figma "Remove"). */
export function RemoveSaved({ productId, name, className }: { productId: string; name: string; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => removeFromWishlist(productId))}
      aria-label={`Remove ${name} from your wishlist`}
      className={cn("z-10 flex size-8 items-center justify-center bg-canvas text-[18px] leading-none font-light hover:bg-panel disabled:opacity-50", className)}
    >
      ×
    </button>
  );
}

/** "Turn off alert" under a sold-out card. */
export function TurnOffAlert({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => cancelAlert(id))}
      aria-label={`Turn off the alert for ${name}`}
      className="flex h-11 w-full items-center justify-center border border-ink px-3 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-panel disabled:opacity-60 lg:h-[52px] lg:text-btn-lg"
    >
      {pending ? "Turning off…" : "Turn off alert"}
    </button>
  );
}

/** "Add 2 in stock to bag": one of each saved bottle that is in stock, then the bag opens. */
export function AddInStock({ variantIds, className }: { variantIds: string[]; className?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const n = variantIds.length;
  if (n === 0) return null;
  return (
    <div className={className}>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            let added = 0;
            let last = "";
            for (const id of variantIds) {
              const r = await addToBag({ variantId: id, qty: 1 });
              if (r.ok) added += 1;
              else last = r.message;
            }
            setError(added < n ? last || "Some bottles couldn't be added." : null);
            if (added) openBag(`${added} bottle${added === 1 ? "" : "s"}`);
          })
        }
        className="flex h-[52px] w-full items-center justify-center bg-ink px-5 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60 lg:h-11 lg:w-auto lg:text-[12px]"
      >
        {pending ? "Adding…" : `Add ${n} in stock to bag`}
      </button>
      {error && <p role="alert" className="mt-2 text-[13px] text-berry">{error}</p>}
    </div>
  );
}

/** Share wishlist: the saved bottles as links, through the phone's share sheet or the clipboard. */
export function ShareWishlist({ items, variant }: { items: { name: string; slug: string }[]; variant: "button" | "link" }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const text = `My Oud & Origin wishlist:\n${items.map((i) => `${i.name}: ${location.origin}/p/${i.slug}`).join("\n")}`;
    try {
      if (navigator.share) await navigator.share({ title: "My wishlist", text });
      else {
        await navigator.clipboard.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 2500);
      }
    } catch {
      /* closed the share sheet */
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className={
        variant === "button"
          ? "flex h-11 items-center justify-center border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-panel"
          : "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2"
      }
    >
      <span aria-live="polite">{done ? "Copied" : variant === "button" ? "Share wishlist" : "Share"}</span>
    </button>
  );
}

/** "Sort: Recently saved" (Figma toolbar). */
export function SortSaved({ value }: { value: string }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-[13px]">
      <span className="text-soft">Sort:</span>
      <select
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(params);
          if (e.target.value === "recent") p.delete("sort");
          else p.set("sort", e.target.value);
          router.replace(`?${p.toString()}`, { scroll: false });
        }}
        className="cursor-pointer bg-transparent pr-1 text-[13px]"
      >
        <option value="recent">Recently saved</option>
        <option value="price-low">Price, low to high</option>
        <option value="price-high">Price, high to low</option>
      </select>
    </label>
  );
}
