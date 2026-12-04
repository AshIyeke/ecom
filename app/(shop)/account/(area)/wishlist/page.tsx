import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getMyAlerts, getWishlist } from "@/lib/data/account";
import { getBundles } from "@/lib/data/bundles";
import { ProductCard } from "@/components/product/product-card";
import { ProductPhoto } from "@/components/product/product-photo";
import { AddBundleButton } from "@/components/product/add-bundle";
import { ItemName } from "@/components/order/order-summary-panel";
import { Gem } from "@/components/ui/gem";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AddInStock, RemoveSaved, ShareWishlist, SortSaved, TurnOffAlert } from "./wishlist-actions";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

const TABS = [
  { id: "all", label: "All" },
  { id: "in-stock", label: "In stock" },
  { id: "sold-out", label: "Sold out" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Wishlist (Figma 219:656 / 219:952): in-stock cards with Add, sold-out cards with the alert, discovery set panel. */
export default async function WishlistPage({ searchParams }: { searchParams: Promise<{ show?: string; sort?: string }> }) {
  const sp = await searchParams;
  const show: Tab = TABS.some((t) => t.id === sp.show) ? (sp.show as Tab) : "all";
  const sort = sp.sort === "price-low" || sp.sort === "price-high" ? sp.sort : "recent";
  const [items, alerts, discovery] = await Promise.all([getWishlist(), getMyAlerts(), getBundles("discovery_fixed")]);
  const alertFor = new Map(alerts.filter((a) => a.kind === "back_in_stock" && a.product).map((a) => [a.product!.id, a.id]));
  const set = discovery.find((b) => !b.soldOut && b.price);

  const inStock = items.filter((i) => i.product.stock !== "sold_out");
  const counts: Record<Tab, number> = { all: items.length, "in-stock": inStock.length, "sold-out": items.length - inStock.length };
  const shown = items
    .filter((i) => (show === "all" ? true : show === "in-stock" ? i.product.stock !== "sold_out" : i.product.stock === "sold_out"))
    .sort((a, b) => (sort === "recent" ? 0 : ((a.product.fromPrice ?? 0) - (b.product.fromPrice ?? 0)) * (sort === "price-low" ? 1 : -1)));
  const buyIds = inStock.flatMap((i) => {
    const v = i.product.variants.find((x) => !x.isSample && x.stock !== "sold_out");
    return v ? [v.id] : [];
  });
  const shareItems = items.map((i) => ({ name: i.product.shelf === "own" ? i.product.displayName : `${i.product.brandName} ${i.product.displayName}`, slug: i.product.slug }));
  const href = (t: Tab) => `/account/wishlist${t === "all" ? "" : `?show=${t}`}${sort !== "recent" ? `${t === "all" ? "?" : "&"}sort=${sort}` : ""}`;

  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="flex flex-col gap-2.5">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase max-lg:hidden">My account · Wishlist</p>
          <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[48px]">Your wishlist</h1>
          <p className="max-w-[460px] text-[14px] text-soft lg:text-[15px]">
            {items.length ? `${items.length} saved. ` : ""}When a sold-out perfume comes back, or a saved price drops, we email you first.
          </p>
        </div>
        {items.length > 0 && (
          <div className="flex shrink-0 gap-3 max-lg:hidden">
            <ShareWishlist items={shareItems} variant="button" />
            <AddInStock variantIds={buyIds} />
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 bg-panel p-6 lg:p-8">
          <p className="text-[16px]">Nothing saved yet.</p>
          <p className="text-[14px] text-soft">Tap the heart on any bottle to keep it here. We tell you when it is back or on sale.</p>
          <Link href="/bestsellers" className="mt-2 flex h-11 items-center bg-ink px-5 text-[12px] font-medium tracking-[0.08em] text-on-ink uppercase hover:bg-[#33332f]">See bestsellers</Link>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4 border-b border-line pb-3.5 max-lg:-mx-4 max-lg:px-4">
            <nav aria-label="Filter saved bottles" className="flex gap-5 lg:gap-7">
              {TABS.map((t) => (
                <Link
                  key={t.id}
                  href={href(t.id)}
                  aria-current={show === t.id ? "page" : undefined}
                  className={cn("text-[12px] tracking-[0.04em] whitespace-nowrap uppercase lg:text-[13px]", show === t.id ? "font-medium text-ink" : "text-soft hover:text-ink")}
                >
                  {t.label} {counts[t.id]}
                </Link>
              ))}
            </nav>
            <div className="lg:hidden"><ShareWishlist items={shareItems} variant="link" /></div>
            <div className="max-lg:hidden"><SortSaved value={sort} /></div>
          </div>

          {shown.length === 0 ? (
            <p className="text-[14px] text-soft">Nothing here. <Link href="/account/wishlist" className="text-ink underline underline-offset-2">See all saved</Link></p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-2 gap-y-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-10">
              {shown.map(({ product, savedPrice }) => {
                const name = product.shelf === "own" ? product.displayName : `${product.brandName} ${product.displayName}`;
                const now = product.fromPrice;
                const dropped = savedPrice !== null && now !== null && now < savedPrice;
                if (product.stock !== "sold_out") {
                  return (
                    <li key={product.id}>
                      <ProductCard product={product} note={dropped ? `Down from ${naira(savedPrice)}` : undefined} />
                    </li>
                  );
                }
                const alertId = alertFor.get(product.id);
                const variant = product.variants.find((v) => !v.isSample) ?? product.variants[0];
                const img = product.image?.url;
                return (
                  <li key={product.id} className="flex flex-col gap-2.5">
                    <div className="relative aspect-square overflow-hidden bg-[linear-gradient(180deg,#ebddcb_0%,#e4d5c0_80%,#d9c5ac_80%,#d3bea3_100%)] lg:aspect-[243/320]">
                      {img && <ProductPhoto src={img} alt={product.image?.alt ?? name} fill sizes="(min-width: 1024px) 243px, 50vw" className={cn("opacity-60", img.startsWith("/") ? "object-cover" : "object-contain p-[14%] mix-blend-multiply")} />}
                      <span className="absolute top-2 left-2 bg-ink px-2 py-1 text-[10px] font-medium tracking-[0.04em] text-on-ink uppercase lg:top-2.5 lg:left-2.5">Sold out</span>
                      <RemoveSaved productId={product.id} name={name} className="absolute top-2 right-2 lg:top-2.5 lg:right-2.5" />
                    </div>
                    {product.family && (
                      <p className="flex items-center gap-1.5 text-[11px] text-soft">
                        <Gem color={product.family.gem} />
                        {product.family.name}
                      </p>
                    )}
                    <p className="text-[12px] font-light tracking-[0.03em] uppercase lg:text-[13px]">
                      <Link href={`/p/${product.slug}`} className="hover:underline"><ItemName row={{ name, product }} /></Link>
                    </p>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={cn("text-[12px] lg:text-[13px]", alertId ? "text-caramel" : "text-soft")}>{alertId ? "Alert on" : "No alert"}</p>
                      {now !== null && <p className="tabular text-[13px] lg:text-[14px]">{naira(now)}</p>}
                    </div>
                    {alertId ? (
                      <TurnOffAlert id={alertId} name={name} />
                    ) : variant ? (
                      <Link href={`/alerts/set?variant=${variant.id}`} className="flex h-11 w-full items-center justify-center border border-ink px-3 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-panel lg:h-[52px] lg:text-btn-lg">
                        Notify me
                      </Link>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          <AddInStock variantIds={buyIds} className="lg:hidden" />
        </>
      )}

      {set && (
        <section aria-labelledby="discovery" className="flex flex-col bg-peach max-lg:-mx-4 lg:flex-row lg:items-center lg:gap-10">
          <div className="flex items-center gap-4 p-4 lg:contents">
            <div className="relative h-[90px] w-[120px] shrink-0 overflow-hidden lg:h-60 lg:w-75">
              <Image src="/images/home/discovery-vials.jpg" alt="" fill sizes="(min-width: 1024px) 300px, 120px" className="object-cover" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5 lg:flex-1 lg:gap-3 lg:py-7 lg:pr-10">
              <p className="text-[11px] font-medium tracking-[0.05em] uppercase max-lg:hidden">Can&rsquo;t decide?</p>
              <h2 id="discovery" className="text-[20px] leading-tight font-light uppercase lg:text-[28px]">Try them on skin first</h2>
              <p className="text-[14px] lg:hidden">{set.vials ?? 6} × {set.vialMl ?? 2} ml vials, {naira(set.price!)}</p>
              <p className="text-[15px] max-lg:hidden">
                The discovery set holds {set.vials ?? 6} {set.vialMl ?? 2} ml vials. Wear each for a day, then buy the one you keep reaching for.
              </p>
              <AddBundleButton slug={set.slug} label={`Add discovery set · ${naira(set.price!)}`} className="pt-1.5 max-lg:hidden" />
            </div>
          </div>
          <AddBundleButton slug={set.slug} label="Add discovery set" block className="px-4 pb-4 lg:hidden" />
        </section>
      )}
    </div>
  );
}
