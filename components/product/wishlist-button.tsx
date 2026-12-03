"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toggleWishlist } from "@/lib/actions/wishlist";
import { useSaved } from "./saved-provider";
import { cn } from "@/lib/utils";

/** Heart: save to wishlist. Optimistic; signed-out shoppers go to sign in and come back. */
export function WishlistButton({ productId, name, className, withLabel = false }: { productId: string; name: string; className?: string; withLabel?: boolean }) {
  const saved = useSaved();
  const on = saved.has(productId);
  const [pending, start] = useTransition();
  const router = useRouter();
  const path = usePathname();

  const click = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    saved.set(productId, !on);
    start(async () => {
      const res = await toggleWishlist(productId, path);
      if (res.ok) saved.set(productId, res.saved);
      else {
        saved.set(productId, on);
        if ("signIn" in res) router.push(res.signIn);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from your wishlist` : `Save ${name} to your wishlist`}
      aria-busy={pending || undefined}
      className={cn(
        "relative z-10 inline-flex items-center justify-center gap-2 transition-colors",
        withLabel ? "h-12 border border-line px-4 text-btn-sm hover:border-ink" : "size-9 bg-canvas/90 hover:bg-canvas",
        className,
      )}
    >
      <Heart aria-hidden className={cn("size-[18px] transition-colors", on ? "fill-berry stroke-berry" : "stroke-ink")} strokeWidth={1.4} />
      {withLabel && <span>{on ? "Saved" : "Save"}</span>}
    </button>
  );
}
