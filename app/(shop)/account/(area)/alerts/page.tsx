import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { getMyAlerts } from "@/lib/data/account";
import { CancelAlert } from "@/components/account/remove-buttons";
import { shortDate, sizeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Alerts", robots: { index: false } };

const KIND: Record<string, string> = {
  back_in_stock: "When it's back in stock",
  price_drop: "When the price drops",
  low_stock: "When it's running low",
};

export default async function AlertsPage() {
  const alerts = await getMyAlerts();
  return (
    <>
      <h1 className="text-h2">Alerts</h1>
      <p className="mt-2 text-body text-soft">Bottles you asked us to watch. We email once, then the alert ends.</p>
      {alerts.length === 0 ? (
        <div className="mt-8 border border-line p-8">
          <p className="text-body-lg">No alerts set.</p>
          <p className="mt-2 text-body text-soft">On a sold-out bottle, choose &ldquo;Notify me&rdquo; and it appears here.</p>
        </div>
      ) : (
        <ul className="mt-8 border-t border-line">
          {alerts.map((a) => {
            const name = a.product ? `${a.product.shelf === "own" ? "Oud & Origin" : a.product.brandName} ${a.product.displayName}` : "A bottle no longer listed";
            return (
              <li key={a.id} className="flex items-center gap-4 border-b border-line py-4">
                <div className="relative size-16 shrink-0 bg-panel">
                  {a.product?.image && <ProductPhoto src={a.product.image.url} alt="" fill sizes="64px" className="object-contain p-1.5" />}
                </div>
                <div className="min-w-0 flex-1 text-body">
                  {a.product ? <Link href={`/p/${a.product.slug}`} className="link-quiet">{name}</Link> : <span>{name}</span>}
                  <p className="text-meta font-normal text-soft">
                    {[a.sizeMl ? sizeLabel(a.sizeMl) : null, KIND[a.kind] ?? a.kind, `set ${shortDate(a.createdAt)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <CancelAlert id={a.id} name={name} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
