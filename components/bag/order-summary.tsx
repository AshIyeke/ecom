import { naira } from "@/lib/format";
import type { Quote } from "@/lib/data/bag";

/**
 * Bag order summary (Figma 194:480): panel with ORDER SUMMARY, subtotal at full price, the set
 * saving in caramel, discount, gift wrap, "Delivery · At checkout", the code field (children),
 * then TOTAL over an ink rule. The checkout button and notes follow as `footer`.
 */
export function OrderSummary({ quote, savingLabel, children, footer }: { quote: Quote; savingLabel: string | null; children?: React.ReactNode; footer?: React.ReactNode }) {
  const saving = Math.max(0, quote.listSubtotal - quote.subtotal);
  const row = (label: React.ReactNode, value: React.ReactNode, valueClass = "") => (
    <div className="flex items-start justify-between gap-4">
      <dt>{label}</dt>
      <dd className={`tabular ${valueClass}`}>{value}</dd>
    </div>
  );
  return (
    <div className="flex flex-col gap-5 bg-panel p-5 lg:p-8">
      <h2 className="text-[20px] font-light uppercase">Order summary</h2>
      <dl className="flex flex-col gap-3.5 text-[15px] lg:gap-5">
        {row("Subtotal", naira(saving ? quote.listSubtotal : quote.subtotal))}
        {saving > 0 && row(savingLabel ?? "Set saving", `−${naira(saving)}`, "text-caramel")}
        {quote.discount > 0 && row(<>Code {quote.discountCode}</>, `−${naira(quote.discount)}`, "text-caramel")}
        {quote.giftWrap > 0 && row("Gift wrap", naira(quote.giftWrap))}
        {quote.extras > 0 && row("Engraving", naira(quote.extras))}
        {row("Delivery", "At checkout", "text-soft")}
      </dl>
      {children}
      <div className="flex items-end justify-between border-t border-ink pt-5">
        <span className="text-[16px] font-medium tracking-[0.04em] uppercase">Total</span>
        <span className="tabular text-[22px]">{naira(quote.total)}</span>
      </div>
      <p className="-mt-3 text-right text-[12px] text-soft">Includes {naira(quote.vatIncluded)} VAT</p>
      {footer}
    </div>
  );
}
