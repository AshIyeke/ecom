"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { addToBag } from "@/lib/actions/bag";
import { naira } from "@/lib/format";
import type { ProductView } from "@/lib/data/catalogue";
import { cn } from "@/lib/utils";

/** Bold part and light part of a name, as the design sets them: KAYALI vanilla | 28 body mist, AMBER MERIDIAN | 03. */
function nameParts(p: ProductView): [string, string] {
  if (p.shelf === "designer") return [p.brandName, ` ${p.displayName}${p.type === "body_mist" ? " body mist" : p.type === "hair_mist" ? " hair mist" : ""}`];
  const [lead, ...rest] = p.displayName.split(" | ");
  return [lead, rest.length ? ` | ${rest.join(" | ")}` : ""];
}

function Row({ product }: { product: ProductView }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const full = product.variants.filter((v) => !v.isSample);
  const buy = full.find((v) => v.stock !== "sold_out");
  const [bold, light] = nameParts(product);
  const href = `/p/${product.slug}`;
  const label = `${bold}${light}`;

  return (
    <li className="relative flex items-center gap-3.5 bg-panel px-3 py-2.5 lg:gap-5 lg:py-3 lg:pr-3.5 lg:pl-4">
      <span className="relative h-14 w-10 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:h-[68px] lg:w-12">
        {product.image && (
          <ProductPhoto
            src={product.image.url}
            alt=""
            fill
            sizes="48px"
            className={product.image.url.startsWith("/") ? "object-cover" : "object-contain p-1 mix-blend-multiply"}
          />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-[12px] lg:gap-3 lg:text-[13px]">
        <Link href={href} className="truncate font-light tracking-[0.03em] uppercase after:absolute after:inset-0">
          <span className="font-semibold">{bold}</span>
          {light}
        </Link>
        <p className="tabular font-semibold">{naira(buy?.price ?? product.fromPrice)}</p>
        {state && <p aria-live="polite" className={cn("text-[12px]", state.ok ? "text-sage" : "text-berry")}>{state.text}</p>}
      </div>
      {buy ? (
        <button
          type="button"
          aria-label={`Add ${label} to bag`}
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await addToBag({ variantId: buy.id, qty: 1 });
              setState(r.ok ? { ok: true, text: "In your bag." } : { ok: false, text: r.message });
            })
          }
          className="relative z-10 flex size-11 shrink-0 items-center justify-center border border-ink bg-canvas text-[18px] font-light hover:bg-ink hover:text-on-ink disabled:opacity-60"
        >
          {pending ? "…" : state?.ok ? "✓" : "+"}
        </button>
      ) : (
        <span className="relative z-10 shrink-0 text-[11px] text-soft">Sold out</span>
      )}
    </li>
  );
}

/** "Wear it with..." (Figma Product v5 168:2712): panel rows with a thumb, name, price and a square + button. */
export function WearWith({ products }: { products: ProductView[] }) {
  if (products.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5 pt-8 lg:pt-9">
      <h2 className="text-[20px] font-light tracking-[0.02em] uppercase lg:text-[22px]">Wear it with...</h2>
      <ul className="flex flex-col gap-2.5">
        {products.map((p) => <Row key={p.id} product={p} />)}
      </ul>
    </div>
  );
}
