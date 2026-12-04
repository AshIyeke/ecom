"use client";

import { useState, useTransition } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { updateLineQty } from "@/lib/actions/bag";
import { naira, sizeLabel } from "@/lib/format";
import type { BagLine as Line } from "@/lib/data/bag";
import { cn } from "@/lib/utils";

export function BagLineRow({ line, compact = false }: { line: Line; compact?: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const setQty = (qty: number) => {
    setError(null);
    start(async () => {
      const res = await updateLineQty(line.id, qty);
      if (!res.ok) setError(res.message);
    });
  };

  const name = (
    <>
      {line.brand && line.kind === "variant" && <span className="font-medium">{line.brand} </span>}
      <span className={line.kind === "variant" ? "font-light" : "font-medium"}>{line.name}</span>
    </>
  );

  return (
    <li className={cn("flex gap-4 border-b border-line py-5", pending && "opacity-60")} aria-busy={pending}>
      <div className="relative size-24 shrink-0 bg-panel lg:size-28">
        {line.image ? <ProductPhoto src={line.image} alt="" fill sizes="112px" className="object-contain p-2" /> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-body leading-snug">
              {line.href ? <Link href={line.href} className="link-quiet">{name}</Link> : name}
            </p>
            {line.kind === "variant" && line.sizeMl && (
              <p className="mt-1 text-meta font-normal text-soft">{sizeLabel(line.sizeMl, line.isSample)}</p>
            )}
            {line.items.length > 0 && (
              <ul className="mt-1 text-meta font-normal text-soft">
                {line.items.map((i, n) => <li key={n}>{i.name}{i.sizeMl ? `, ${sizeLabel(i.sizeMl)}` : ""}</li>)}
              </ul>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-price">{naira(line.lineTotal)}</p>
            {line.listUnitPrice > line.unitPrice && (
              <p className="tabular text-meta font-normal text-soft">
                <s>{naira(line.listUnitPrice * line.qty)}</s>
              </p>
            )}
          </div>
        </div>
        {(line.problem || error) && <p role="alert" className="mt-2 text-meta text-berry">{error ?? line.problem}</p>}
        {!compact ? (
          <div className="mt-auto flex items-center justify-between pt-3">
            <div className="flex items-center border border-line" role="group" aria-label={`Quantity of ${line.name}`}>
              <button type="button" aria-label="One fewer" disabled={pending} onClick={() => setQty(line.qty - 1)} className="inline-flex size-9 items-center justify-center hover:bg-panel disabled:opacity-40">
                <Minus className="size-3.5" />
              </button>
              <span className="tabular w-8 text-center text-body" aria-live="polite">{line.qty}</span>
              <button type="button" aria-label="One more" disabled={pending || line.qty >= line.maxQty} onClick={() => setQty(line.qty + 1)} className="inline-flex size-9 items-center justify-center hover:bg-panel disabled:opacity-40">
                <Plus className="size-3.5" />
              </button>
            </div>
            <button type="button" disabled={pending} onClick={() => setQty(0)} className="text-meta underline underline-offset-2">
              Remove
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
