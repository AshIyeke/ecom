"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { addToBag } from "@/lib/actions/bag";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { VariantView } from "@/lib/data/catalogue";

type Props = {
  productName: string;
  variants: VariantView[];
  lowStockUnder: number;
};

/**
 * Size selector + Add to bag. When the main button scrolls out of view a sticky
 * bar with the same action appears at the bottom (phone and desktop).
 */
export function BuyBox({ productName, variants, lowStockUnder }: Props) {
  const firstInStock = variants.find((v) => !v.isSample && v.stock !== "sold_out") ?? variants.find((v) => v.stock !== "sold_out") ?? variants[0];
  const [selectedId, setSelectedId] = useState(firstInStock?.id);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [stickyVisible, setStickyVisible] = useState(false);
  const mainButton = useRef<HTMLDivElement>(null);

  const selected = variants.find((v) => v.id === selectedId) ?? firstInStock;
  const soldOut = !selected || selected.stock === "sold_out";

  useEffect(() => {
    const el = mainButton.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStickyVisible(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const add = () => {
    if (!selected || soldOut) return;
    setMessage(null);
    start(async () => {
      const res = await addToBag({ variantId: selected.id, qty: 1 });
      setMessage(res.ok ? { ok: true, text: `Added ${sizeLabel(selected.sizeMl, selected.isSample)} to your bag.` } : { ok: false, text: res.message });
    });
  };

  const stockLine = (v: VariantView) =>
    v.stock === "sold_out" ? "Sold out" : v.available < lowStockUnder ? `Only ${v.available} left` : "In stock, ready to send";

  return (
    <div>
      <fieldset>
        <legend className="text-meta mb-3">Size</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {variants.map((v) => {
            const on = v.id === selected?.id;
            const out = v.stock === "sold_out";
            return (
              <label
                key={v.id}
                className={cn(
                  "relative flex cursor-pointer flex-col gap-1 border px-4 py-3 transition-colors",
                  on ? "border-ink" : "border-line hover:border-soft",
                  out && "text-soft",
                )}
              >
                <input type="radio" name="size" value={v.id} checked={on} onChange={() => setSelectedId(v.id)} className="sr-only" />
                <span className={cn("text-body font-medium", out && "line-through")}>{v.isSample ? `${sizeLabel(v.sizeMl)} sample` : sizeLabel(v.sizeMl) || v.label}</span>
                <span className="tabular text-meta font-normal">{naira(v.price)}</span>
                {on && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-ink" />}
              </label>
            );
          })}
        </div>
      </fieldset>

      {selected && (
        <div className="mt-5 flex items-center justify-between">
          <Price value={selected.price} was={selected.onSale ? selected.listPrice : undefined} className="text-[18px]" />
          <span className={cn("text-meta", selected.stock === "sold_out" ? "text-berry" : selected.stock === "low_stock" ? "text-caramel" : "text-sage")}>
            {stockLine(selected)}
          </span>
        </div>
      )}

      <div ref={mainButton} className="mt-5">
        {soldOut ? (
          <Button asChild variant="secondary" block>
            <Link href={`/alerts/set?variant=${selected?.id ?? ""}`}>Tell me when it&rsquo;s back</Link>
          </Button>
        ) : (
          <Button block onClick={add} disabled={pending}>
            {pending ? "Adding…" : "Add to bag"}
          </Button>
        )}
      </div>

      <div aria-live="polite" className="min-h-6">
        {message && (
          <p className={cn("mt-3 flex flex-wrap items-center gap-x-3 text-body", message.ok ? "text-sage" : "text-berry")}>
            {message.text}
            {message.ok && (
              <Link href="/bag" className="text-ink underline underline-offset-2">View bag</Link>
            )}
          </p>
        )}
      </div>

      {/* Sticky buy bar */}
      <div
        aria-hidden={!stickyVisible}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/95 backdrop-blur-sm transition-transform duration-300 ease-quiet",
          stickyVisible ? "translate-y-0" : "pointer-events-none translate-y-full",
        )}
      >
        <div className="px-edge flex items-center gap-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium">{productName}</p>
            {selected && (
              <p className="tabular text-meta font-normal text-soft">
                {sizeLabel(selected.sizeMl, selected.isSample)} · {naira(selected.price)}
              </p>
            )}
          </div>
          {soldOut ? (
            <Button asChild variant="secondary" size="sm" tabIndex={stickyVisible ? 0 : -1}>
              <Link href={`/alerts/set?variant=${selected?.id ?? ""}`}>Notify me</Link>
            </Button>
          ) : (
            <Button size="sm" onClick={add} disabled={pending} tabIndex={stickyVisible ? 0 : -1}>
              {pending ? "Adding…" : "Add to bag"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
