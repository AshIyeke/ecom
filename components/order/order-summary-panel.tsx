import { ProductPhoto } from "@/components/product/product-photo";
import type { OrderView } from "@/lib/data/orders";
import type { ProductView } from "@/lib/data/catalogue";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

type Line = OrderView["lines"][number];

/** "Kayali Vanilla | 28 + Smoked Agarwood | 07 (set, 10% off)" → its parts and the set's saving. */
function parseLine(l: Line) {
  const m = l.name.match(/^(.*?)\s*\((set, (\d+)% off|[^)]*)\)$/);
  const base = m ? m[1] : l.name;
  const pct = m?.[3] ? Number(m[3]) : 0;
  const list = pct ? Math.round(l.lineTotal / (1 - pct / 100)) : l.lineTotal;
  return { base, parts: base.split(" + "), pct, list };
}

function findProduct(part: string, catalogue: ProductView[]) {
  const key = part.trim().toLowerCase();
  return catalogue.find((p) => p.displayName.toLowerCase() === key || `${p.brandName} ${p.displayName}`.toLowerCase() === key);
}

export type Row = { key: string; product: ProductView | undefined; name: string; detail: string; total: number; list: number; variantId?: string; setPct?: number };

/**
 * A set is stored as one line; the design lists its parts with their set prices. Find the sizes
 * whose discounted total matches the line (orders keep no variant ids for sets); otherwise one row.
 */
export function rowsFor(l: Line, catalogue: ProductView[], kids: Line[]): Row[] {
  const { parts, pct, list } = parseLine(l);
  // Orders placed through checkout keep a set's parts as child lines: share the set price by full price.
  if (kids.length) {
    const found = kids.map((c) => {
      const p = catalogue.find((x) => x.slug === c.productSlug);
      const v = p?.variants.find((x) => !x.isSample && Number(x.sizeMl) === Number(c.sizeMl));
      return { c, p, full: (v?.listPrice ?? 0) * c.qty * l.qty };
    });
    const fullSum = found.reduce((n, f) => n + f.full, 0);
    if (fullSum > 0 && found.every((f) => f.full > 0)) {
      let left = l.lineTotal;
      return found
        .map((f, i) => {
          const total = i === found.length - 1 ? left : Math.round((l.lineTotal * f.full) / fullSum);
          left -= total;
          const name = f.p && f.p.shelf !== "own" ? `${f.p.brandName} ${f.p.displayName}` : f.c.name;
          const v = f.p?.variants.find((x) => !x.isSample && Number(x.sizeMl) === Number(f.c.sizeMl));
          const setPct = f.full > 0 ? Math.round((1 - l.lineTotal / fullSum) * 100) : 0;
          return { key: f.c.id, product: f.p, name, detail: [sizeLabel(f.c.sizeMl), `Qty ${f.c.qty * l.qty}`].filter(Boolean).join(" · "), total, list: f.full, variantId: v?.id, setPct: setPct > 0 ? setPct : undefined };
        })
        .sort((a, b) => Number(b.product?.shelf === "own") - Number(a.product?.shelf === "own"));
    }
  }
  const lone = (l.productSlug ? catalogue.find((p) => p.slug === l.productSlug) : undefined) ?? findProduct(parts[0], catalogue);
  const single: Row[] = [{ key: l.id, variantId: parts.length < 2 ? lone?.variants.find((v) => !v.isSample && Number(v.sizeMl) === Number(l.sizeMl))?.id : undefined, product: lone, name: parts[0], detail: [parts.length > 1 ? `with ${parts.slice(1).join(" + ")}` : l.sizeMl ? sizeLabel(l.sizeMl) : null, `Qty ${l.qty}`].filter(Boolean).join(" · "), total: l.lineTotal, list }];
  if (parts.length < 2 || !pct) return single;
  // A name can belong to a perfume and a body mist: try every size of every match.
  const options = parts.map((n) => {
    const key = n.trim().toLowerCase();
    return catalogue
      .filter((p) => p.displayName.toLowerCase() === key || `${p.brandName} ${p.displayName}`.toLowerCase() === key)
      .flatMap((p) => p.variants.filter((v) => !v.isSample).map((v) => ({ p, v })));
  });
  if (options.some((o) => !o.length)) return single;
  const combos = options.reduce<(typeof options)[number][]>((acc, os) => acc.flatMap((c) => os.map((o) => [...c, o])), [[]]);
  const per = (o: { v: { listPrice: number } }) => Math.round((o.v.listPrice * (100 - pct)) / 100) * l.qty;
  const match = combos.find((c) => Math.abs(c.reduce((n, o) => n + per(o), 0) - l.lineTotal) <= c.length);
  if (!match) return single;
  return match
    .map((o, i) => ({ key: `${l.id}-${i}`, product: o.p, name: parts[i], detail: [sizeLabel(o.v.sizeMl), `Qty ${l.qty}`].filter(Boolean).join(" · "), total: per(o), list: o.v.listPrice * l.qty, variantId: o.v.id, setPct: pct }))
    .sort((a, b) => Number(b.product?.shelf === "own") - Number(a.product?.shelf === "own"));
}

/** Lines as shown (sets as their parts), samples, full-price subtotal and the set saving. */
export function orderBreakdown(order: Pick<OrderView, "lines" | "subtotal">, catalogue: ProductView[]) {
  const parents = order.lines.filter((l) => !l.parentId && !l.isFreeSample);
  const samples = order.lines.filter((l) => l.isFreeSample).map((l) => l.name.replace(/\s*\(free sample\)$/i, ""));
  const rows = parents.flatMap((l) => rowsFor(l, catalogue, order.lines.filter((c) => c.parentId === l.id)));
  const listSubtotal = rows.reduce((n, r) => n + r.list, 0) || order.subtotal;
  const saving = Math.max(0, listSubtotal - order.subtotal);
  const sets = [...new Set(rows.flatMap((r) => (r.setPct ? [r.setPct] : [])))];
  const savingLabel = sets.length === 1 ? `Layering set, ${sets[0]}% off` : "Set savings";
  return { rows, samples, listSubtotal, saving, savingLabel };
}

/** "SMOKED AGARWOOD | 07", "KAYALI VANILLA | 28": the lead (house name or brand) in SemiBold. */
export function ItemName({ row }: { row: Pick<Row, "name" | "product"> }) {
  const p = row.product;
  const designer = p && p.shelf !== "own" && row.name.startsWith(p.brandName);
  const [head, ...tail] = row.name.split(" | ");
  const bold = designer ? p.brandName : head;
  const light = designer ? ` ${row.name.slice(p.brandName.length).trim()}` : tail.length ? ` | ${tail.join(" | ")}` : "";
  return (
    <>
      <span className="font-semibold">{bold}</span>
      {light}
    </>
  );
}

/** The products in an order (a set as its parts), own shelf first: for order photos. */
export function orderProducts(order: Pick<OrderView, "lines">, catalogue: ProductView[]): ProductView[] {
  const parents = order.lines.filter((l) => !l.parentId && !l.isFreeSample);
  const found = parents.flatMap((l) => rowsFor(l, catalogue, order.lines.filter((c) => c.parentId === l.id))).flatMap((r) => (r.product ? [r.product] : []));
  return [...new Map(found.map((p) => [p.id, p])).values()];
}

/**
 * Order summary panel (Figma confirmation 200:514): lines with photo, name in caps (bold lead),
 * size · qty and price; free samples in one line; subtotal at full price, set saving in caramel,
 * delivery, then PAID / TOTAL over an ink rule. `footer` carries the help line and links.
 */
export function OrderSummaryPanel({
  order,
  catalogue,
  deliveryLabel,
  totalLabel = "Paid",
  title = "Your order",
  footer,
  className,
  prices = true,
  samplesLabel = "Free samples",
}: {
  order: OrderView;
  catalogue: ProductView[];
  deliveryLabel: string;
  /** Off on Track: lines and samples only, then the footer. */
  prices?: boolean;
  samplesLabel?: string;
  totalLabel?: string;
  title?: string;
  footer?: React.ReactNode;
  className?: string;
}) {
  const { rows, samples, listSubtotal, saving, savingLabel } = orderBreakdown(order, catalogue);

  return (
    <div className={cn("flex flex-col gap-[18px] bg-panel p-5 lg:p-8", className)}>
      <div className="flex items-center justify-between uppercase">
        <h2 className="text-[20px] font-light">{title}</h2>
        {prices && <span className="text-[12px] font-medium tracking-[0.04em] text-soft">{order.number}</span>}
      </div>
      <ul className="flex flex-col gap-[18px]">
        {rows.map((r) => {
          const img = r.product?.image?.url ?? null;
          return (
            <li key={r.key} className="flex items-center gap-3.5">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)]">
                {img && <ProductPhoto src={img} alt="" fill sizes="64px" className={img.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-[12px]">
                <p className="font-light tracking-[0.03em] uppercase">
                  <ItemName row={r} />
                </p>
                <p className="text-soft">{r.detail}</p>
              </div>
              {prices && <p className="tabular shrink-0 text-[14px]">{naira(r.total)}</p>}
            </li>
          );
        })}
      </ul>
      {samples.length > 0 && (
        <p className="pt-1 text-[12px] text-soft">
          {samplesLabel}: {samples.length > 1 ? `${samples.slice(0, -1).join(", ")} and ${samples.at(-1)}` : samples[0]}{prices ? ", 2 ml each" : ""}
        </p>
      )}
      {prices && (
      <dl className="flex flex-col gap-3 border-t border-line pt-5 text-[14px]">
        <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd className="tabular">{naira(listSubtotal)}</dd></div>
        {saving > 0 && (
          <div className="flex justify-between gap-4">
            <dt>{savingLabel}</dt>
            <dd className="tabular text-caramel">−{naira(saving)}</dd>
          </div>
        )}
        {order.discount > 0 && (
          <div className="flex justify-between gap-4"><dt>Code {order.discountCode}</dt><dd className="tabular text-caramel">−{naira(order.discount)}</dd></div>
        )}
        {order.giftWrap > 0 && <div className="flex justify-between gap-4"><dt>Gift wrap</dt><dd className="tabular">{naira(order.giftWrap)}</dd></div>}
        <div className="flex justify-between gap-4"><dt>{deliveryLabel}</dt><dd className="tabular">{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd></div>
        <div className="flex items-end justify-between border-t border-ink pt-4">
          <dt className="text-[15px] font-medium tracking-[0.04em] uppercase">{totalLabel}</dt>
          <dd className="tabular text-[22px]">{naira(order.total)}</dd>
        </div>
        <p className="-mt-1 text-right text-[12px] text-soft">Includes {naira(order.vatIncluded)} VAT</p>
      </dl>
      )}
      {footer && <div className={cn("flex flex-col gap-2.5 border-t border-line text-[13px] text-soft", prices ? "pt-3" : "pt-4")}>{footer}</div>}
    </div>
  );
}

/** "Same-day delivery, Lagos", "Atelier pickup"… for an order's method id. */
export function deliveryLabelFor(method: string): string {
  return (
    { "same-day": "Same-day delivery, Lagos", "next-day": "Next-day delivery, Lagos", pickup: "Atelier pickup", nationwide: "Nationwide delivery", worldwide: "Delivery outside Nigeria" }[method] ??
    "Delivery"
  );
}
