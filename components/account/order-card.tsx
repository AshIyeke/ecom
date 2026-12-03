import Link from "next/link";
import type { OrderSummary } from "@/lib/data/account";
import { StatusBadge } from "@/components/order/order-parts";
import { naira, shortDate } from "@/lib/format";

export function OrderCard({ order }: { order: OrderSummary }) {
  const names = order.itemNames.slice(0, 2).join(", ");
  const more = order.itemNames.length - 2;
  return (
    <article className="relative flex flex-col gap-3 border border-line p-5 transition-colors hover:border-ink sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="text-body font-medium">
          <Link href={`/account/orders/${order.number}`} className="after:absolute after:inset-0">{order.number}</Link>
        </h3>
        <p className="mt-1 text-meta font-normal text-soft">
          {shortDate(order.placedAt)} · {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
        </p>
        <p className="mt-2 truncate text-body">{names}{more > 0 ? ` and ${more} more` : ""}</p>
      </div>
      <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
        <StatusBadge status={order.status} />
        <span className="tabular text-price">{naira(order.total)}</span>
      </div>
    </article>
  );
}
