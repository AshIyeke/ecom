"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ProductPhoto } from "@/components/product/product-photo";
import { BagLineRow } from "@/components/bag/bag-line";
import { addBundleToBag, readBag, type DrawerBag } from "@/lib/actions/bag";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

const EVENT = "oo:bag-open";

/** Open the bag drawer, e.g. right after Add to bag. `added` shows as "Added: …". */
export function openBag(added?: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { added } }));
}

/**
 * Bag drawer (Figma 195:519): 480 px panel from the right on desktop, full screen on the phone.
 * Header "YOUR BAG | n" + Close, the "Added:" notice, same-day cut-off note, compact lines,
 * the discovery-set add-on, then subtotal, the ink price · CHECKOUT button and View bag.
 */
export function BagDrawer() {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [bag, setBag] = useState<DrawerBag | null>(null);
  const [pending, start] = useTransition();
  const [upsellError, setUpsellError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<Element | null>(null);
  const router = useRouter();
  const path = usePathname();

  const load = useCallback(() => {
    start(async () => setBag(await readBag()));
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      returnFocus.current = document.activeElement;
      setAdded((e as CustomEvent<{ added?: string }>).detail?.added ?? null);
      setUpsellError(null);
      setOpen(true);
      load();
    };
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, [load]);

  // A route change (Checkout, View bag, a product link) closes it.
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      (returnFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [open]);

  const changed = () => {
    load();
    router.refresh();
  };

  if (!open) return null;
  const count = bag?.count ?? 0;
  const saving = bag && bag.listSubtotal > bag.subtotal;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-drawer-title"
        className="flex h-full w-full flex-col bg-canvas shadow-[-8px_0_40px_rgba(26,20,15,0.12)] sm:w-[480px]"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-4 pt-6 pb-5 sm:px-7">
          <h2 id="bag-drawer-title" className="text-[20px] font-light tracking-[0.03em] uppercase">
            <span className="font-semibold">Your bag</span> | {count}
          </h2>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
            Close
          </button>
        </div>
        {added && <p className="shrink-0 bg-panel px-4 py-3 text-[13px] sm:px-7" role="status">Added: {added}.</p>}

        <div className="flex-1 overflow-y-auto px-4 pt-5 sm:px-7" data-lenis-prevent aria-busy={pending}>
          {!bag ? (
            <p className="py-10 text-center text-[13px] text-soft">Loading your bag…</p>
          ) : bag.lines.length === 0 ? (
            <div className="flex flex-col gap-4 py-6">
              <p className="text-[15px] text-soft">Nothing in here yet. Start with a bestseller, or let the quiz pick for you.</p>
              <Link href="/our-perfumes" className="flex h-[52px] items-center justify-center bg-ink text-btn-lg text-on-ink">Shop our perfumes</Link>
              <Link href="/finder" className="flex h-[52px] items-center justify-center border border-ink text-btn-lg">Take the scent quiz</Link>
            </div>
          ) : (
            <>
              {bag.cutoff && <p className="bg-peach px-4 py-3.5 text-[14px]">Order by {bag.cutoff} for same-day delivery in Lagos.</p>}
              <ul>
                {bag.lines.map((l) => (
                  <BagLineRow key={l.id} line={l} size="drawer" onChange={changed} />
                ))}
              </ul>
              {bag.upsell && (
                <div className="flex items-center gap-3.5 border-b border-line py-5">
                  <div className="relative h-[70px] w-14 shrink-0 overflow-hidden bg-panel">
                    {bag.upsell.image && <ProductPhoto src={bag.upsell.image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-[11px] font-medium tracking-[0.04em] text-caramel uppercase">Add the discovery set</p>
                    <p className="text-[13px] font-light tracking-[0.03em] uppercase">
                      <span className="font-semibold">{bag.upsell.name}</span>
                      {bag.upsell.vials && bag.upsell.vialMl ? ` | ${bag.upsell.vials} × ${bag.upsell.vialMl} ml` : ""}
                    </p>
                    {bag.upsell.price !== null && <p className="tabular text-[13px] text-soft">{naira(bag.upsell.price)}</p>}
                    {upsellError && <p role="alert" className="text-meta text-berry">{upsellError}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const r = await addBundleToBag({ slug: bag.upsell!.slug });
                        if (!r.ok) setUpsellError(r.message);
                        setBag(await readBag());
                        router.refresh();
                      })
                    }
                    className="flex h-11 shrink-0 items-center border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-ink hover:text-on-ink disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {bag && bag.lines.length > 0 && (
          <div className="flex shrink-0 flex-col gap-3 px-4 pt-6 pb-7 sm:px-7">
            <div className="tabular flex justify-between text-[15px] font-medium">
              <span>Subtotal</span>
              <span>{naira(bag.subtotal)}</span>
            </div>
            <p className="text-[12px] text-soft">{saving ? "Set saving included. " : ""}Delivery and codes at checkout.</p>
            {bag.hasProblems ? (
              <Link href="/bag" className="flex h-[52px] items-center justify-center border border-berry text-btn-lg text-berry">
                Something changed. Review your bag
              </Link>
            ) : (
              <Link href="/checkout" className={cn("flex h-[52px] items-center justify-between bg-ink px-6 text-[13px] text-on-ink hover:bg-[#33332f]", pending && "opacity-70")}>
                <span className="tabular font-semibold">{naira(bag.subtotal)}</span>
                <span className="font-medium tracking-[0.08em] uppercase">Checkout</span>
              </Link>
            )}
            <Link href="/bag" className="self-center pt-1 text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
              View bag
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
