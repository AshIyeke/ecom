import { naira } from "@/lib/format";
import type { Quote } from "@/lib/data/bag";

/** Totals panel. Delivery shows "Chosen at checkout" until a method is picked. */
export function OrderSummary({ quote, deliveryLabel, children }: { quote: Quote; deliveryLabel?: string | null; children?: React.ReactNode }) {
  const row = (label: React.ReactNode, value: React.ReactNode, cls = "") => (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 ${cls}`}>
      <dt>{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
  return (
    <div className="bg-panel p-6 lg:p-8">
      <h2 className="text-btn-lg">Order summary</h2>
      <dl className="mt-5 text-body">
        {row(`Subtotal (${quote.itemCount} ${quote.itemCount === 1 ? "item" : "items"})`, naira(quote.subtotal))}
        {quote.discount > 0 && row(<>Discount{quote.discountCode ? ` (${quote.discountCode})` : ""}</>, <span className="text-berry">-{naira(quote.discount)}</span>)}
        {row(
          <>Delivery{deliveryLabel ? <span className="text-soft">, {deliveryLabel}</span> : null}</>,
          quote.deliveryMethod ? (quote.deliveryFee === 0 ? "Free" : naira(quote.deliveryFee)) : <span className="text-soft">Chosen at checkout</span>,
        )}
        {quote.giftWrap > 0 && row("Gift wrap", naira(quote.giftWrap))}
        {quote.extras > 0 && row("Engraving", naira(quote.extras))}
        <div className="mt-3 border-t border-line pt-3">
          {row(<span className="font-medium">Total</span>, <span className="text-[18px] font-semibold">{naira(quote.total)}</span>)}
          <p className="text-meta font-normal text-soft">Includes {naira(quote.vatIncluded)} VAT</p>
        </div>
      </dl>
      {children}
    </div>
  );
}
