import Link from "next/link";
import type { OrderStatus, OrderView } from "@/lib/data/orders";
import { friendlyTime, naira, sizeLabel } from "@/lib/format";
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

const STEP_LABEL: Partial<Record<OrderStatus, string>> = { paid: "Paid", packed: "Packed", with_rider: "With rider", ready_to_collect: "Ready to collect", delivered: "Delivered" };

/**
 * Step line (Figma confirmation 200:462): square markers joined by a rule, ink when reached.
 * Under each step: when it happened (caramel), or what to expect (`expect`, by status).
 */
export function OrderTimeline({
  order,
  expect = {},
  lead,
  reached = {},
}: {
  order: OrderView;
  expect?: Partial<Record<OrderStatus, string>>;
  /** A step before Paid while the order waits for its money (caramel marker): "Waiting for transfer". */
  lead?: { label: string; note: React.ReactNode };
  /** Note for a step once reached (default: when it happened), e.g. with_rider → "Left Ikoyi at 5:05 pm". */
  reached?: Partial<Record<OrderStatus, (at: string) => string>>;
}) {
  if (order.status === "cancelled" || (order.status === "awaiting_payment" && !lead)) return null;
  const steps = order.deliveryMethod === "pickup" ? PICKUP_STEPS : DELIVERY_STEPS;
  const reachedAt = (s: OrderStatus) => [...order.events].reverse().find((e) => e.to === s)?.at ?? (s === "paid" ? order.paidAt : null);
  const current = steps.indexOf(order.status as OrderStatus);
  const doneIdx = order.status === "awaiting_payment" ? -1 : current === -1 ? steps.length - 1 : current;

  return (
    <ol className="flex flex-col gap-4 sm:flex-row sm:gap-0">
      {lead && (
        <li className="flex flex-1 gap-3 sm:flex-col sm:gap-2.5">
          <div className="flex flex-col items-center sm:flex-row" aria-hidden>
            <span className="size-3.5 shrink-0 border border-ink bg-caramel" />
            <span className="w-px flex-1 bg-ink max-sm:min-h-5 sm:h-px sm:w-auto" />
          </div>
          <div className="flex flex-col gap-[3px] pr-3 text-[12px]">
            <span className="font-medium tracking-[0.04em] uppercase">
              {lead.label}
              <span className="sr-only"> (current step)</span>
            </span>
            <span className="tabular text-caramel">{lead.note}</span>
          </div>
        </li>
      )}
      {steps.map((s, i) => {
        const done = i <= doneIdx;
        const at = reachedAt(s);
        const last = i === steps.length - 1;
        return (
          <li key={s} className="flex flex-1 gap-3 sm:flex-col sm:gap-2.5">
            <div className="flex flex-col items-center sm:flex-row" aria-hidden>
              <span className={cn("size-3.5 shrink-0 border border-ink", done ? "bg-ink" : "bg-canvas")} />
              {!last && <span className="w-px flex-1 bg-ink max-sm:min-h-5 sm:h-px sm:w-auto" />}
            </div>
            <div className="flex flex-col gap-[3px] pr-3 text-[12px]">
              <span className={cn("font-medium tracking-[0.04em] uppercase", done ? "text-ink" : "text-soft")}>
                {STEP_LABEL[s] ?? STATUS_LABEL[s]}
                {done && i === doneIdx && <span className="sr-only"> (current step)</span>}
              </span>
              {done && at ? (
                <span className={cn("tabular", i === doneIdx ? "text-caramel" : "text-soft")}>{reached[s]?.(at) ?? friendlyTime(at)}</span>
              ) : expect[s] ? (
                <span className="text-soft">{expect[s]}</span>
              ) : null}
            </div>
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

/**
 * Compact tracker (Figma account 208:584): a 3 px bar per step, ink once reached, with the step
 * under it in caps. `short` uses "Rider" for the phone.
 */
export function StepBars({ order, className }: { order: Pick<OrderView, "status" | "deliveryMethod">; className?: string }) {
  if (order.status === "cancelled" || order.status === "awaiting_payment") return null;
  const steps = order.deliveryMethod === "pickup" ? PICKUP_STEPS : DELIVERY_STEPS;
  const current = steps.indexOf(order.status);
  const done = current === -1 ? steps.length - 1 : current;
  return (
    <ol className={cn("flex gap-1 lg:gap-0", className)}>
      {steps.map((s, i) => (
        <li key={s} className="flex min-w-0 flex-1 flex-col gap-2 lg:gap-2.5 lg:pr-1.5 lg:last:pr-0">
          <span aria-hidden className={cn("h-[3px] w-full", i <= done ? "bg-ink" : "bg-ink/15")} />
          <span className={cn("truncate text-[10px] tracking-[0.03em] uppercase lg:text-[12px]", i <= done ? "font-medium" : "text-soft")}>
            {s === "with_rider" ? (
              <>
                <span className="lg:hidden">Rider</span>
                <span className="max-lg:hidden">With rider</span>
              </>
            ) : (
              STEP_LABEL[s]
            )}
            {i === done && <span className="sr-only"> (now)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
