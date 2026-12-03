import Link from "next/link";
import type { OrderStatus, OrderView } from "@/lib/data/orders";
import { dateTime, naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Confirmed",
  packed: "Packed",
  with_rider: "Out for delivery",
  ready_to_collect: "Ready to collect",
  delivered: "Delivered",
  return_requested: "Return requested",
  returned: "Returned",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

const DELIVERY_STEPS: OrderStatus[] = ["paid", "packed", "with_rider", "delivered"];
const PICKUP_STEPS: OrderStatus[] = ["paid", "packed", "ready_to_collect", "delivered"];

export function StatusBadge({ status }: { status: OrderStatus }) {
  const tone =
    status === "cancelled" || status === "awaiting_payment"
      ? "bg-panel text-soft"
      : status === "delivered" || status === "refunded"
        ? "bg-sage-bg text-sage"
        : "bg-ink text-on-ink";
  return <span className={cn("inline-flex h-7 items-center px-2.5 text-meta", tone)}>{STATUS_LABEL[status]}</span>;
}

/** Step line: Confirmed → Packed → Out for delivery → Delivered, with times from order_events. */
export function OrderTimeline({ order }: { order: OrderView }) {
  if (order.status === "cancelled" || order.status === "awaiting_payment") return null;
  const steps = order.deliveryMethod === "pickup" ? PICKUP_STEPS : DELIVERY_STEPS;
  const reachedAt = (s: OrderStatus) => [...order.events].reverse().find((e) => e.to === s)?.at;
  const current = steps.indexOf(order.status as OrderStatus);
  const doneIdx = current === -1 ? steps.length - 1 : current;

  return (
    <ol className="grid grid-cols-4 gap-2">
      {steps.map((s, i) => {
        const done = i <= doneIdx;
        const at = reachedAt(s);
        return (
          <li key={s} className="flex flex-col gap-2">
            <span aria-hidden className={cn("h-0.5", done ? "bg-ink" : "bg-line")} />
            <span className={cn("text-meta", done ? "text-ink" : "text-soft")}>
              {STATUS_LABEL[s]}
              {done && i === doneIdx && <span className="sr-only"> (current step)</span>}
            </span>
            {at && done && <span className="tabular text-meta font-normal text-soft">{dateTime(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderLines({ order, hidePrices = false }: { order: OrderView; hidePrices?: boolean }) {
  const parents = order.lines.filter((l) => !l.parentId);
  const children = (id: string) => order.lines.filter((l) => l.parentId === id);
  return (
    <div>
      <ul className="border-t border-line">
        {parents.map((l) => (
          <li key={l.id} className="flex justify-between gap-4 border-b border-line py-4 text-body">
            <div className="min-w-0">
              <p>
                {l.productSlug && !l.isFreeSample && !children(l.id).length ? <Link href={`/p/${l.productSlug}`} className="link-quiet">{l.name}</Link> : l.name}
                {l.qty > 1 && <span className="text-soft"> × {l.qty}</span>}
              </p>
              {l.sizeMl && <p className="text-meta font-normal text-soft">{sizeLabel(l.sizeMl, l.isFreeSample)}</p>}
              {children(l.id).length > 0 && (
                <ul className="mt-1 text-meta font-normal text-soft">
                  {children(l.id).map((c) => <li key={c.id}>{c.name}{c.sizeMl ? `, ${sizeLabel(c.sizeMl)}` : ""}</li>)}
                </ul>
              )}
            </div>
            {!hidePrices && <p className="tabular shrink-0">{l.isFreeSample ? "Free" : naira(l.lineTotal)}</p>}
          </li>
        ))}
      </ul>
      {!hidePrices && (
        <dl className="mt-4 text-body">
          <div className="flex justify-between py-1"><dt>Subtotal</dt><dd className="tabular">{naira(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between py-1"><dt>Discount{order.discountCode ? ` (${order.discountCode})` : ""}</dt><dd className="tabular text-berry">-{naira(order.discount)}</dd></div>}
          <div className="flex justify-between py-1"><dt>Delivery</dt><dd className="tabular">{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd></div>
          {order.giftWrap > 0 && <div className="flex justify-between py-1"><dt>Gift wrap</dt><dd className="tabular">{naira(order.giftWrap)}</dd></div>}
          <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-medium">Total</dt>
            <dd className="tabular text-[18px] font-semibold">{naira(order.total)}</dd>
          </div>
          <p className="text-meta font-normal text-soft">Includes {naira(order.vatIncluded)} VAT</p>
        </dl>
      )}
    </div>
  );
}

export function DeliveryBlock({ order, atelierAddress }: { order: OrderView; atelierAddress?: string }) {
  const a = order.address;
  return (
    <div className="text-body">
      <p className="text-meta font-normal text-soft">{order.deliveryMethod === "pickup" ? "Collect from" : "Delivering to"}</p>
      {order.deliveryMethod === "pickup" ? (
        <p className="mt-1">{atelierAddress ?? "Our atelier"}</p>
      ) : (
        <p className="mt-1">
          {[order.firstName && `${order.firstName} ${order.lastName ?? ""}`.trim(), a?.street, a?.area, a?.state ?? a?.country].filter(Boolean).join(", ")}
          {a?.landmark && <span className="block text-soft">{a.landmark}</span>}
        </p>
      )}
    </div>
  );
}
