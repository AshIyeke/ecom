import { naira } from "@/lib/format";
import type { Quote } from "@/lib/data/bag";

/** Checkout summary: the bag's lines and totals, updated as delivery and gift options change. */
export function OrderSummaryClient({
  quote,
  lines,
  deliveryChosen,
  busy,
  children,
}: {
  quote: Quote;
  lines: { id: string; name: string; detail: string; qty: number; total: number }[];
  deliveryChosen: boolean;
  busy?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-panel p-6 lg:p-8" aria-busy={busy}>
      <h2 className="text-btn-lg">Order summary</h2>
      <ul className="mt-5 flex flex-col gap-3 border-b border-line pb-5">
        {lines.map((l) => (
          <li key={l.id} className="flex justify-between gap-4 text-body">
            <span className="min-w-0">
              <span className="block">{l.name}{l.qty > 1 && <span className="text-soft"> × {l.qty}</span>}</span>
              {l.detail && <span className="block text-meta font-normal text-soft">{l.detail}</span>}
            </span>
            <span className="tabular shrink-0">{naira(l.total)}</span>
          </li>
        ))}
      </ul>
      <dl className={`mt-4 text-body transition-opacity ${busy ? "opacity-50" : ""}`}>
        <div className="flex justify-between py-1"><dt>Subtotal</dt><dd className="tabular">{naira(quote.subtotal)}</dd></div>
        {quote.discount > 0 && (
          <div className="flex justify-between py-1"><dt>Discount{quote.discountCode ? ` (${quote.discountCode})` : ""}</dt><dd className="tabular text-berry">-{naira(quote.discount)}</dd></div>
        )}
        <div className="flex justify-between py-1">
          <dt>Delivery</dt>
          <dd className="tabular">{deliveryChosen ? (quote.deliveryFee === 0 ? "Free" : naira(quote.deliveryFee)) : <span className="text-soft">Choose below</span>}</dd>
        </div>
        {quote.giftWrap > 0 && <div className="flex justify-between py-1"><dt>Gift wrap</dt><dd className="tabular">{naira(quote.giftWrap)}</dd></div>}
        <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-medium">Total</dt>
          <dd className="tabular text-[18px] font-semibold">{naira(quote.total)}</dd>
        </div>
        <p className="text-meta font-normal text-soft">Includes {naira(quote.vatIncluded)} VAT</p>
      </dl>
      {children}
    </div>
  );
}
