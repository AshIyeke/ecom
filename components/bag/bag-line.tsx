"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ProductPhoto } from "@/components/product/product-photo";
import { saveLineForLater, updateLineQty } from "@/lib/actions/bag";
import { naira, sizeLabel } from "@/lib/format";
import type { BagLine as Line } from "@/lib/data/bag";
import { cn } from "@/lib/utils";

/** Bold part and light part of a line name: KAYALI vanilla | 28, SMOKED AGARWOOD | 07. */
function nameParts(line: Line): [string, string] {
  if (line.kind === "variant" && line.brand && line.brand !== "Oud & Origin") return [line.brand, ` ${line.name}`];
  const [lead, ...rest] = line.name.split(" | ");
  return [lead, rest.length ? ` | ${rest.join(" | ")}` : ""];
}

/**
 * One bag line (Figma Bag 194:417, drawer 195:528): 4:5 photo, name in caps (bold lead), kind and
 * size, set tag, square − n + stepper and the price with the full price struck when a set saves.
 * The page size adds Remove / Save for later; the drawer is compact.
 */
export function BagLineRow({ line, size = "page", onChange }: { line: Line; size?: "page" | "drawer"; onChange?: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const path = usePathname();
  const router = useRouter();
  const page = size === "page";
  const [bold, light] = nameParts(line);
  const studio = line.image?.startsWith("/") ?? false;
  const kindLine =
    line.kind === "variant"
      ? [line.isSample ? "Sample" : line.detail, line.sizeMl ? sizeLabel(line.sizeMl) : null].filter(Boolean).join(" · ")
      : line.items.map((i) => `${i.name}${i.sizeMl ? `, ${sizeLabel(i.sizeMl)}` : ""}`).join(" + ");
  const was = line.listUnitPrice > line.unitPrice ? line.listUnitPrice * line.qty : null;

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.message ?? "That didn't work. Try again.");
      onChange?.();
    });
  };
  const setQty = (qty: number) => run(() => updateLineQty(line.id, qty));
  const saveForLater = () =>
    run(async () => {
      const res = await saveLineForLater(line.id, path);
      if (!res.ok && "signIn" in res) {
        router.push(res.signIn);
        return { ok: true };
      }
      return res;
    });

  const step = page ? "size-11" : "size-9";
  const stepper = (
    <div className="flex shrink-0 items-center border border-ink" role="group" aria-label={`Quantity of ${line.name}`}>
      <button type="button" aria-label="One fewer" disabled={pending} onClick={() => setQty(line.qty - 1)} className={cn(step, "inline-flex items-center justify-center text-[16px] font-light hover:bg-panel disabled:opacity-40")}>
        −
      </button>
      <span className={cn("tabular inline-flex w-8 items-center justify-center text-[14px] font-medium", page ? "h-11" : "h-9")} aria-live="polite">
        {line.qty}
      </span>
      <button type="button" aria-label="One more" disabled={pending || line.qty >= line.maxQty} onClick={() => setQty(line.qty + 1)} className={cn(step, "inline-flex items-center justify-center text-[16px] font-light hover:bg-panel disabled:opacity-40")}>
        +
      </button>
    </div>
  );
  const price = (
    <div className={cn("tabular flex shrink-0 flex-col items-end gap-1", page && "lg:w-[140px]")}>
      <p className="text-[15px] lg:text-[16px]">{naira(line.lineTotal)}</p>
      {was && <s className="text-[13px] text-soft">{naira(was)}</s>}
    </div>
  );

  return (
    <li className={cn("flex border-b border-line", page ? "gap-4 py-5 lg:gap-6 lg:py-6" : "gap-4 py-5", pending && "opacity-60")} aria-busy={pending}>
      <div className={cn("relative shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)]", page ? "h-[125px] w-[100px] lg:h-[150px] lg:w-[120px]" : "h-[90px] w-[72px]")}>
        {line.image && (
          <ProductPhoto src={line.image} alt="" fill sizes="120px" className={studio ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:gap-2">
        <p className={cn("font-light tracking-[0.03em] uppercase", page ? "text-[14px] lg:text-[16px]" : "text-[13px]")}>
          {line.href ? (
            <Link href={line.href} className="hover:underline hover:underline-offset-2">
              <span className="font-semibold">{bold}</span>
              {light}
            </Link>
          ) : (
            <>
              <span className="font-semibold">{bold}</span>
              {light}
            </>
          )}
        </p>
        {kindLine && <p className={cn("text-soft", page ? "text-[13px] lg:text-[14px]" : "text-[12px]")}>{kindLine}</p>}
        {line.tag && page && (
          <span className="self-start border border-caramel px-2 py-1 text-[11px] font-medium tracking-[0.04em] text-caramel uppercase">{line.tag}</span>
        )}
        {(line.problem || error) && <p role="alert" className="text-meta text-berry">{error ?? line.problem}</p>}
        {page ? (
          <>
            <div className="flex items-center justify-between gap-4 pt-2 lg:hidden">
              {stepper}
              {price}
            </div>
            <div className="flex gap-5 pt-2 text-[12px] font-medium tracking-[0.04em] text-soft uppercase lg:pt-3">
              <button type="button" disabled={pending} onClick={() => setQty(0)} className="uppercase underline underline-offset-2 hover:text-ink">
                Remove
              </button>
              {line.productId && (
                <button type="button" disabled={pending} onClick={saveForLater} className="uppercase underline underline-offset-2 hover:text-ink">
                  Save for later
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between gap-4 pt-1.5">
            {stepper}
            {price}
          </div>
        )}
      </div>
      {page && (
        <>
          <div className="hidden w-[120px] shrink-0 lg:block">{stepper}</div>
          <div className="hidden lg:block">{price}</div>
        </>
      )}
    </li>
  );
}
