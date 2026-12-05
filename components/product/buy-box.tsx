"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { addToBag } from "@/lib/actions/bag";
import { setStockAlert, type AlertState } from "@/lib/actions/wishlist";
import { openBag } from "@/components/bag/bag-drawer";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { VariantView } from "@/lib/data/catalogue";

type Props = {
  productName: string;
  variants: VariantView[];
  lowStockUnder: number;
  thumb: string | null;
  /** "Same-day delivery in Lagos when you order by 2 pm" */
  delivery: string | null;
  /** "Two free samples go in every bag." */
  samples: string;
  /** Info chip beside "Size": "See our bottles" (own) or "Two sizes" (designer, Figma 248:1065). */
  sizeChip: { label: string; href: string };
  /** Designer bottles: peach "Authentic" note with a link to the checks (Figma 248:1288). */
  authentic?: boolean;
  /** Sold-out panel copy (Figma 341:2426), eg "Batch 07 has sold out. …" */
  soldOutText: string;
};

const sizeText = (v: VariantView) => (v.isSample ? `${sizeLabel(v.sizeMl)} sample` : sizeLabel(v.sizeMl) || v.label);

function Caret() {
  return <span aria-hidden className="size-0 shrink-0 border-x-4 border-t-[5px] border-x-transparent border-t-current" />;
}

function Thumb({ src, className }: { src: string | null; className: string }) {
  return (
    <span className={cn("relative shrink-0 overflow-hidden rounded-[2px] bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]", className)}>
      {src && <ProductPhoto src={src} alt="" fill sizes="40px" className={src.startsWith("/") ? "object-cover" : "object-contain p-0.5 mix-blend-multiply"} />}
    </span>
  );
}

/**
 * Size select, the ink "price · ADD TO BAG" button, delivery and samples lines (Figma Product v5
 * Size/Buy 168:2666). When the button scrolls away a sticky bar takes over: floating on desktop
 * (168:2728, with its own size select), full width on the phone (170:2832).
 */
export function BuyBox({ productName, variants, lowStockUnder, thumb, delivery, samples, sizeChip, authentic, soldOutText }: Props) {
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
      setMessage(res.ok ? { ok: true, text: `${productName}, ${sizeText(selected)}, is in your bag.` } : { ok: false, text: res.message });
      if (res.ok) openBag(`${productName}, ${sizeText(selected)}`);
    });
  };

  const options = variants.map((v) => (
    <option key={v.id} value={v.id}>
      {sizeText(v)}, {naira(v.price)}{v.stock === "sold_out" ? " (sold out)" : ""}
    </option>
  ));
  const stockNote =
    selected?.stock === "sold_out" ? "This size is sold out." : selected && selected.available < lowStockUnder ? `Only ${selected.available} left in this size.` : null;
  const tabIdx = stickyVisible ? 0 : -1;

  return (
    <div>
      {/* Size */}
      <div className="flex flex-col gap-3 pt-7 lg:gap-3.5 lg:pt-9">
        <div className="flex items-center justify-between">
          <label htmlFor="size" className="text-[13px] font-medium tracking-[0.04em] uppercase">Size</label>
          <a href={sizeChip.href} className="inline-flex items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-[11px] text-soft hover:text-ink">
            <span aria-hidden className="size-[11px] rounded-full border border-current" /> {sizeChip.label}
          </a>
        </div>
        <div className="relative flex h-14 items-center gap-4 border border-ink bg-canvas px-4 lg:h-[60px]">
          <Thumb src={thumb} className="h-10 w-[26px]" />
          <span className="flex-1 text-[15px]">{selected ? `${sizeText(selected)}${soldOut ? " · sold out" : ""}` : "No sizes"}</span>
          {selected && <span className="tabular text-[15px]">{naira(selected.price)}</span>}
          <Caret />
          <select
            id="size"
            value={selected?.id ?? ""}
            onChange={(e) => setSelectedId(e.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {options}
          </select>
        </div>
      </div>

      {/* Buy */}
      <div className="flex flex-col gap-2 pt-3.5 lg:pt-[18px]">
        <div ref={mainButton}>
          {soldOut ? (
            selected ? <SoldOutNotify key={selected.id} variantId={selected.id} text={soldOutText} /> : null
          ) : (
            <button
              type="button"
              onClick={add}
              disabled={pending}
              className="flex h-[52px] w-full items-center justify-between bg-ink px-5 text-[13px] text-on-ink transition-colors hover:bg-[#33332f] disabled:opacity-70 lg:px-8"
            >
              <span className="tabular font-semibold">{selected && naira(selected.price)}</span>
              <span className="font-medium tracking-[0.08em] uppercase">{pending ? "Adding…" : "Add to bag"}</span>
            </button>
          )}
        </div>
        {delivery && !soldOut && (
          <p className="flex items-center gap-2.5 bg-[#dce6c8] py-2 pl-3 text-[12px] text-sage lg:pl-3.5 lg:text-[13px]">
            <span aria-hidden className="h-[11px] w-4 shrink-0 rounded-[2px] border border-current" />
            {delivery}
          </p>
        )}
        {authentic && !soldOut && (
          <p className="flex items-center gap-2.5 bg-peach px-3 py-2.5 text-[12px] lg:px-3.5 lg:text-[13px]">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-ink" />
            <span className="flex-1">Authentic. Sealed box, batch code checked by hand.</span>
            <a href="#checks" className="shrink-0 text-[12px] font-medium underline underline-offset-2">How we check</a>
          </p>
        )}
        {!soldOut && <p className="text-[11px] text-soft">{samples}</p>}
        {stockNote && !soldOut && <p className="text-[12px] text-caramel">{stockNote}</p>}
        <div aria-live="polite">
          {message && (
            <p className={cn("flex flex-wrap items-center gap-x-3 text-body", message.ok ? "text-sage" : "text-berry")}>
              {message.text}
              {message.ok && <Link href="/bag" className="text-ink underline underline-offset-2">View bag</Link>}
            </p>
          )}
        </div>
      </div>

      {/* Sticky bars */}
      <div
        aria-hidden={!stickyVisible}
        className={cn(
          "fixed z-30 transition-[transform,opacity] duration-300 ease-quiet",
          "inset-x-0 bottom-0 flex items-center gap-3 border-t border-line bg-canvas px-4 pt-3 pb-5",
          "lg:inset-x-auto lg:bottom-6 lg:left-1/2 lg:w-auto lg:min-w-[664px] lg:-translate-x-1/2 lg:gap-4 lg:border-0 lg:py-3.5 lg:pr-4 lg:pl-5 lg:shadow-[0_8px_32px_rgba(0,0,0,0.12)]",
          stickyVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0 lg:translate-y-4",
        )}
      >
        <Thumb src={thumb} className="h-[46px] w-[30px] lg:h-11 lg:w-7" />
        <div className="flex min-w-0 flex-col gap-0.5 lg:max-w-[280px] lg:flex-1">
          <p className="truncate text-[11px] tracking-[0.02em] uppercase lg:overflow-visible lg:text-[13px] lg:whitespace-normal">{productName}</p>
          <p className="tabular text-[11px] text-soft lg:text-[12px]">
            <span className="lg:hidden">{selected && sizeText(selected)}</span>
            <span className="hidden lg:inline">{selected && naira(selected.price)}</span>
          </p>
        </div>
        {variants.length > 0 && (
          <label className="relative hidden h-11 w-[150px] shrink-0 items-center gap-4 border border-ink pr-4 pl-3 text-[12px] tracking-[0.04em] uppercase lg:flex">
            <span className="flex-1">{selected && sizeText(selected)}</span>
            <Caret />
            <select
              aria-label="Size"
              tabIndex={tabIdx}
              value={selected?.id ?? ""}
              onChange={(e) => setSelectedId(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {options}
            </select>
          </label>
        )}
        {soldOut ? (
          <Link href={`/alerts/set?variant=${selected?.id ?? ""}`} tabIndex={tabIdx} className="flex h-[52px] flex-1 items-center justify-center border border-ink text-btn-sm lg:h-11 lg:w-60 lg:flex-none">
            Notify me
          </Link>
        ) : (
          <button
            type="button"
            onClick={add}
            disabled={pending}
            tabIndex={tabIdx}
            className="flex h-[52px] min-w-0 flex-1 items-center justify-between bg-ink px-4 text-[13px] text-on-ink disabled:opacity-70 lg:h-11 lg:w-60 lg:flex-none lg:px-5 lg:text-[12px]"
          >
            <span className="tabular font-semibold">{selected && naira(selected.price)}</span>
            <span className="font-medium tracking-[0.08em] uppercase">
              {pending ? "Adding…" : <><span className="lg:hidden">Add</span><span className="hidden lg:inline">Add to bag</span></>}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

/** Sold out · notify (Figma 341:2426): one back-in-stock email for the chosen size. */
function SoldOutNotify({ variantId, text }: { variantId: string; text: string }) {
  const [state, action, pending] = useActionState<AlertState, FormData>(setStockAlert, { status: "idle" });
  const [email, setEmail] = useState(""); // controlled, so a failed submit keeps what was typed
  const err = state.status === "error" ? state.fieldErrors?.email ?? state.message : null;
  return (
    <div id="notify" className="flex scroll-mt-28 flex-col gap-2.5 bg-panel px-4 py-3.5 lg:px-5">
      <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Sold out</p>
      {state.status === "ok" ? (
        <p role="status" className="text-[14px] leading-[1.5]">
          You&rsquo;re on the list. We&rsquo;ll email <b className="font-medium">{state.message}</b> once when it&rsquo;s back.{" "}
          <Link href="/account/alerts" className="underline underline-offset-2">Your alerts</Link>
        </p>
      ) : (
        <>
          <p className="text-[14px] leading-[1.5]">{text}</p>
          <form action={action} className="flex flex-col gap-2 sm:flex-row" noValidate>
            <input type="hidden" name="variantId" value={variantId} />
            {/* Opens the confirmation (Figma 606:11642) once the alert is saved. */}
            <input type="hidden" name="confirm" value="1" />
            <label htmlFor="notify-email" className="sr-only">Your email</label>
            <input
              id="notify-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!err || undefined}
              aria-describedby={err ? "notify-error" : undefined}
              className="h-[52px] w-full min-w-0 border border-ink bg-canvas px-4 text-[14px] placeholder:text-soft aria-invalid:border-berry sm:flex-1"
            />
            <button type="submit" disabled={pending} className="flex h-[52px] shrink-0 items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60">
              {pending ? "Saving…" : "Notify me"}
            </button>
          </form>
          {err && <p id="notify-error" role="alert" className="text-[13px] text-berry">{err}</p>}
        </>
      )}
    </div>
  );
}
