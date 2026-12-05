"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { addBundleToBag } from "@/lib/actions/bag";
import { openBag } from "@/components/bag/bag-drawer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AddBundleButton({ slug, variantIds, label = "Add set to bag", price, disabled, block, className, buttonClassName, variant, name }: {
  slug: string;
  variantIds?: string[];
  label?: string;
  /** Shows the price on the left and the label on the right, like the design's price bars. */
  price?: string;
  disabled?: boolean;
  block?: boolean;
  className?: string;
  buttonClassName?: string;
  variant?: "primary" | "secondary";
  /** When given, a successful add opens the bag drawer with this name instead of the inline note. */
  name?: string;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className={className}>
      <Button
        block={block}
        variant={variant}
        className={cn(price && "justify-between gap-8 px-5 lg:px-8", buttonClassName)}
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            const r = await addBundleToBag({ slug, variantIds });
            if (r.ok && name) {
              setMsg(null);
              openBag(name);
            } else setMsg(r.ok ? { ok: true, text: "Added to your bag." } : { ok: false, text: r.message });
          })
        }
      >
        {price && <span className="tabular text-[13px] font-semibold tracking-normal">{price}</span>}
        <span>{pending ? "Adding…" : label}</span>
      </Button>
      <div aria-live="polite" className={name ? undefined : "min-h-6"}>
        {msg && (
          <p className={cn("mt-3 flex flex-wrap gap-x-3 text-body", msg.ok ? "text-sage" : "text-berry")}>
            {msg.text}
            {msg.ok && <Link href="/bag" className="text-ink underline underline-offset-2">View bag</Link>}
          </p>
        )}
      </div>
    </div>
  );
}
