"use client";

import { useState } from "react";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Quote } from "@/lib/data/bag";

export type SummaryLine = { id: string; image: string | null; bold: string; light: string; detail: string; total: number };

/**
 * Checkout summary (Figma 197:544): panel with lines (photo, name, size · qty, price), the free
 * samples, totals and reassurance. On the phone it folds behind "Show order summary" (198:443).
 */
export function OrderSummaryClient({
  quote,
  lines,
  samplesLine,
  savingLabel,
  deliveryLabel,
  busy,
}: {
  quote: Quote;
  lines: SummaryLine[];
  samplesLine: string | null;
  savingLabel: string;
  /** "Same-day delivery, Lagos" once a method is picked. */
  deliveryLabel: string | null;
  busy?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const saving = Math.max(0, quote.listSubtotal - quote.subtotal);
  const row = (label: React.ReactNode, value: React.ReactNode, valueClass = "") => (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className={cn("tabular", valueClass)}>{value}</dd>
    </div>
  );

  return (
    <div className="bg-panel max-lg:-mx-4" aria-busy={busy}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="order-summary"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between p-4 lg:hidden"
      >
        <span className="flex items-center gap-2 text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
          {open ? "Hide" : "Show"} order summary
          <span aria-hidden className={cn("size-0 border-x-4 border-t-[5px] border-x-transparent border-t-current transition-transform", open && "rotate-180")} />
        </span>
        <span className="tabular text-[16px] font-medium">{naira(quote.total)}</span>
      </button>

      <div id="order-summary" className={cn("flex-col gap-[18px] px-4 pb-6 lg:flex lg:p-8", open ? "flex" : "hidden")}>
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-light uppercase max-lg:sr-only">Order summary</h2>
          <Link href="/bag" className="text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 max-lg:ml-auto">Edit bag</Link>
        </div>
        <ul className="flex flex-col gap-[18px]">
          {lines.map((l) => (
            <li key={l.id} className="flex items-center gap-3.5">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)]">
                {l.image && (
                  <ProductPhoto src={l.image} alt="" fill sizes="64px" className={l.image.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-[12px]">
                <p className="font-light tracking-[0.03em] uppercase">
                  <span className="font-semibold">{l.bold}</span>
                  {l.light}
                </p>
                <p className="text-soft">{l.detail}</p>
              </div>
              <p className="tabular shrink-0 text-[14px]">{naira(l.total)}</p>
            </li>
          ))}
        </ul>
        {samplesLine && <p className="pt-1 text-[12px] text-soft">{samplesLine}</p>}
        <dl className={cn("flex flex-col gap-3 border-t border-line pt-5 text-[14px] transition-opacity", busy && "opacity-50")}>
          {row("Subtotal", naira(saving ? quote.listSubtotal : quote.subtotal))}
          {saving > 0 && row(savingLabel, `−${naira(saving)}`, "text-caramel")}
          {quote.discount > 0 && row(<>Code {quote.discountCode}</>, `−${naira(quote.discount)}`, "text-caramel")}
          {quote.giftWrap > 0 && row("Gift wrap", naira(quote.giftWrap))}
          {quote.extras > 0 && row("Engraving", naira(quote.extras))}
          {row(deliveryLabel ?? "Delivery", deliveryLabel ? (quote.deliveryFee === 0 ? "Free" : naira(quote.deliveryFee)) : "Choose below", deliveryLabel ? "" : "text-soft")}
          <div className="flex items-end justify-between border-t border-ink pt-4">
            <dt className="text-[15px] font-medium tracking-[0.04em] uppercase">Total</dt>
            <dd className="tabular text-[22px]">{naira(quote.total)}</dd>
          </div>
          <p className="-mt-1 text-right text-[12px] text-soft">Includes {naira(quote.vatIncluded)} VAT</p>
        </dl>
        <div className="flex flex-col gap-2.5 border-t border-line pt-3 text-[13px] text-soft">
          <p>Designer bottles arrive sealed, batch codes checked.</p>
          <p>Questions? <Link href="/contact" className="underline underline-offset-2 hover:text-ink">Chat with us</Link>.</p>
        </div>
      </div>
    </div>
  );
}
