import type { Metadata } from "next";
import Link from "next/link";
import { getMyOrders, type OrderSummary } from "@/lib/data/account";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { orderToken } from "@/lib/order-link";
import { orderProducts } from "@/components/order/order-summary-panel";
import { ProductPhoto } from "@/components/product/product-photo";
import { CARD_STATUS, IN_PROGRESS, RETURNS, itemsText, orderNote } from "@/components/account/order-text";
import { naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BuyAgain } from "./[number]/buy-again";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

const TABS = [
  { id: "all", label: "All", test: () => true },
  { id: "in-progress", label: "In progress", test: (o: OrderSummary) => IN_PROGRESS.includes(o.status) },
  { id: "delivered", label: "Delivered", test: (o: OrderSummary) => o.status === "delivered" },
  { id: "returns", label: "Returns", test: (o: OrderSummary) => RETURNS.includes(o.status) },
] as const;

const BACKDROP = "bg-[linear-gradient(180deg,#ebddcb_0%,#e4d5c0_80%,#d9c5ac_80%,#d3bea3_100%)]";

function Photo({ product, className }: { product: ProductView; className?: string }) {
  const url = product.image!.url;
  return (
    <div className={cn("relative shrink-0 overflow-hidden", BACKDROP, className)}>
      <ProductPhoto src={url} alt="" fill sizes="88px" className={url.startsWith("/") ? "object-cover" : "object-contain p-2.5 mix-blend-multiply"} />
    </div>
  );
}

/** Your orders (Figma 213:557 / 215:583): filter tabs, one card per order (peach while in progress). */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const [{ show }, orders, settings, catalogue] = await Promise.all([searchParams, getMyOrders(), getSettings(), getCatalogue()]);
  const tab = TABS.find((t) => t.id === show) ?? TABS[0];
  const list = orders.filter(tab.test);
  const first = orders.at(-1);
  const since = first ? new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(first.placedAt)) : null;

  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      <div className="flex flex-col gap-2 lg:gap-2.5">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase max-lg:hidden">My account · Orders</p>
        <h1 className="text-[32px] leading-tight font-light uppercase lg:text-[44px]">Your orders</h1>
        <p className="text-[14px] text-soft lg:text-[15px]">
          {orders.length ? `${orders.length} ${orders.length === 1 ? "order" : "orders"} since ${since}.` : "No orders yet."}
          <span className="max-lg:hidden"> Receipts and returns live inside each order.</span>
        </p>
      </div>

      {orders.length > 0 && (
        <nav aria-label="Show orders" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
          <ul className="flex min-w-max gap-6 border-b border-line lg:min-w-0 lg:gap-8">
            {TABS.map((t) => {
              const n = orders.filter(t.test).length;
              const on = t.id === tab.id;
              return (
                <li key={t.id}>
                  <Link
                    href={t.id === "all" ? "/account/orders" : `/account/orders?show=${t.id}`}
                    aria-current={on ? "page" : undefined}
                    scroll={false}
                    className={cn("-mb-px flex border-b-2 pb-3.5 text-[13px] tracking-[0.03em] whitespace-nowrap uppercase", on ? "border-ink font-medium" : "border-transparent text-soft hover:text-ink")}
                  >
                    {t.label} {n}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {orders.length === 0 ? (
        <div className="flex flex-col gap-4 bg-peach px-5 py-6 lg:p-10">
          <h2 className="text-[20px] font-light uppercase lg:text-[30px]">Nothing here yet</h2>
          <p className="text-[14px] lg:text-[15px]">When you order, you can follow it here from packing to your door.</p>
          <Link href="/shop" className="flex h-[52px] items-center justify-center self-start bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Start shopping</Link>
        </div>
      ) : list.length === 0 ? (
        <p className="border border-line p-7 text-[14px] text-soft">No {tab.label.toLowerCase()} orders.</p>
      ) : (
        <ul className="flex flex-col gap-3 lg:gap-4">
          {list.map((o) => {
            const live = IN_PROGRESS.includes(o.status);
            const photos = orderProducts(o, catalogue).filter((p) => p.image);
            const view = `/account/orders/${o.number}`;
            const note = orderNote(o, settings);
            return (
              <li key={o.number} className={cn("flex flex-col gap-3.5 p-4 lg:flex-row lg:items-center lg:gap-8 lg:p-7", live ? "bg-peach" : "border border-line bg-canvas")}>
                <div className="flex min-w-0 flex-1 items-center gap-3.5 lg:gap-8">
                  {/* Photos: one on the phone, two on desktop (the second slot stays empty) */}
                  {photos[0] ? <Photo product={photos[0]} className="h-20 w-16 lg:hidden" /> : <div className={cn("h-20 w-16 shrink-0 lg:hidden", BACKDROP)} />}
                  <div className="flex shrink-0 gap-2 max-lg:hidden">
                    {[0, 1].map((i) => (photos[i] ? <Photo key={i} product={photos[i]} className="h-27.5 w-22" /> : <div key={i} className={cn("h-27.5 w-22", i === 0 && BACKDROP)} />))}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 lg:gap-2">
                    <div className="flex items-center justify-between gap-3.5 lg:justify-start">
                      <p className="text-[14px] font-medium tracking-[0.03em] uppercase">{o.number}</p>
                      <p className="text-[13px] text-soft max-lg:hidden">Placed {shortDate(o.placedAt)}</p>
                      <p className="tabular text-[14px] lg:hidden">{naira(o.total)}</p>
                    </div>
                    <h2 className="text-[20px] font-light uppercase lg:text-[22px]">{CARD_STATUS[o.status]}</h2>
                    <p className={cn("text-[14px] max-lg:hidden", !live && "text-soft")}>{note}</p>
                    <p className="text-[14px] max-lg:hidden">{itemsText(o.itemNames)}</p>
                    <p className="text-[12px] text-soft lg:hidden">{shortDate(o.placedAt)} · {note}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-3.5 lg:items-end">
                  <p className="tabular text-[18px] max-lg:hidden">{naira(o.total)}</p>
                  {live ? (
                    <>
                      <Link href={`/track?number=${o.number}&t=${orderToken(o.number)}`} className="flex h-[52px] items-center justify-center bg-ink px-5 text-btn-lg text-on-ink hover:bg-[#33332f] lg:h-11 lg:text-[12px]">
                        Track order
                      </Link>
                      <Link href={view} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft max-lg:hidden">View order</Link>
                    </>
                  ) : (
                    <>
                      <Link href={view} className="flex h-11 items-center justify-center border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-panel">
                        View order
                      </Link>
                      {o.status !== "cancelled" && <BuyAgain number={o.number} asLink className="flex flex-col items-end max-lg:hidden" />}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="flex flex-col gap-2 pt-2 text-[14px] text-soft sm:flex-row sm:items-baseline">
        Ordered before you had an account?
        <Link href="/track" className="text-[12px] font-medium tracking-[0.04em] text-ink uppercase underline underline-offset-2 hover:text-soft">
          Find it with your order number
        </Link>
      </p>
    </div>
  );
}
