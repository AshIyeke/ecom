import type { Metadata } from "next";
import Link from "next/link";
import { getMyAlerts, getProfile } from "@/lib/data/account";
import { ProductPhoto } from "@/components/product/product-photo";
import { ItemName } from "@/components/order/order-summary-panel";
import { ConsentToggles } from "@/components/account/details-forms";
import { CancelAlert } from "@/components/account/remove-buttons";
import { shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Alerts", robots: { index: false } };

const KIND: Record<string, string> = { back_in_stock: "back-in-stock", price_drop: "price-drop", low_stock: "low-stock" };

/** Alerts and emails (Figma 221:1237 / 222:861): channel toggles, then the alerts you have set. */
export default async function AlertsPage() {
  const [alerts, profile] = await Promise.all([getMyAlerts(), getProfile()]);
  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase max-lg:hidden">My account · Alerts</p>
        <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[48px]">Alerts and emails</h1>
        <p className="text-[14px] text-soft lg:text-[15px]">Choose what we send and where. Order updates by email always come; the rest is up to you.</p>
      </div>

      <ConsentToggles profile={profile} />

      <section aria-labelledby="your-alerts" className="flex flex-col">
        <h2 id="your-alerts" className="pb-4 text-[20px] font-light uppercase lg:text-[22px]">Your back-in-stock alerts</h2>
        {alerts.length === 0 ? (
          <p className="border-t border-line pt-5 text-[14px] text-soft">No alerts set. On a sold-out bottle, choose &ldquo;Notify me&rdquo; and it appears here.</p>
        ) : (
          <ul className="border-t border-line">
            {alerts.map((a) => {
              const p = a.product;
              const name = p ? (p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`) : "A bottle no longer listed";
              const img = p?.image?.url;
              const state = p ? (p.stock === "sold_out" ? "Sold out" : "Back in stock") : null;
              return (
                <li key={a.id} className="flex items-center gap-4 border-b border-line py-4 lg:gap-5">
                  <div className="relative h-[70px] w-14 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)]">
                    {img && <ProductPhoto src={img} alt="" fill sizes="56px" className={img.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-[13px] font-light tracking-[0.03em] uppercase">
                      {p ? <Link href={`/p/${p.slug}`} className="hover:underline"><ItemName row={{ name, product: p }} /></Link> : name}
                    </p>
                    <p className="text-[13px] text-soft">
                      {[state, a.sizeMl ? `${a.sizeMl} ml` : null, `${KIND[a.kind] ?? "alert"} alert set ${shortDate(a.createdAt)}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <CancelAlert id={a.id} name={name} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
