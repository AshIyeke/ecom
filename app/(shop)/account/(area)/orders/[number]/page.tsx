import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser, getRefunds } from "@/lib/data/account";
import { getOrderForViewer } from "@/lib/data/orders";
import { getOpenReturnFor } from "@/lib/data/returns";
import { returnWindow } from "@/lib/domain/returns";
import { getSettings } from "@/lib/data/settings";
import { orderToken } from "@/lib/order-link";
import { DeliveryBlock, OrderLines, OrderTimeline, StatusBadge } from "@/components/order/order-parts";
import { Button } from "@/components/ui/button";
import { dateTime, naira, shortDate } from "@/lib/format";
import { BuyAgain } from "./buy-again";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Order ${number.toUpperCase()}`, robots: { index: false } };
}

const PAYMENT_LABEL: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD" };
const REFUND_TO: Record<string, string> = {
  card: "your card",
  original_method: "the way you paid",
  bank_transfer: "your bank account",
  store_credit: "store credit",
};

export default async function OrderDetailPage({ params }: Props) {
  const { number } = await params;
  await getAccountUser(`/account/orders/${number}`);
  // Without a link token this returns only the shopper's own orders (or any, for staff).
  const [order, settings] = await Promise.all([getOrderForViewer(number), getSettings()]);
  if (!order) notFound();
  const [refunds, openReturn] = await Promise.all([getRefunds(order.id), getOpenReturnFor(order.id)]);
  const canReturn = !openReturn && returnWindow(order, settings.returns).canReturn;
  const cancelled = order.status === "cancelled";
  const cancelledAt = [...order.events].reverse().find((e) => e.to === "cancelled")?.at;
  const everPaid = !!order.paidAt;

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-meta font-normal text-soft">
        <Link href="/account/orders" className="hover:text-ink">Orders</Link> <span aria-hidden>/</span> <span className="text-ink">{order.number}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2">{order.number}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-meta font-normal text-soft">Placed {dateTime(order.placedAt)}</p>

      {order.status === "awaiting_payment" && (
        <div className="mt-8 flex flex-col gap-4 bg-panel p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body">
            We&rsquo;re waiting for your payment{order.expiresAt ? <> and holding your items until {dateTime(order.expiresAt)}</> : null}.
          </p>
          {order.paymentMethod === "bank_transfer" && order.transferAccount ? (
            <Button asChild size="sm"><Link href={`/checkout/transfer?order=${order.number}&t=${orderToken(order.number)}`}>See transfer details</Link></Button>
          ) : (
            <Button asChild size="sm" variant="secondary"><Link href="/bag">Back to your bag</Link></Button>
          )}
        </div>
      )}

      {cancelled && (
        <div className="mt-8 border-l-2 border-berry bg-panel p-5">
          <p className="text-body font-medium">Cancelled{cancelledAt ? ` on ${shortDate(cancelledAt)}` : ""}</p>
          {order.cancelReason && <p className="mt-1 text-body text-soft">{order.cancelReason}</p>}
          {refunds.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-1 text-body">
              {refunds.map((r, i) => (
                <li key={i}>
                  <span className="tabular font-semibold">{naira(r.amount)}</span> back to {REFUND_TO[r.destination] ?? r.destination}
                  {r.status === "processed"
                    ? `, sent ${shortDate(r.processedAt)}.`
                    : `, usually within ${r.workingDays ?? 5} working days.`}
                </li>
              ))}
            </ul>
          ) : everPaid ? (
            <p className="mt-3 text-body">Your refund is being prepared. We&rsquo;ll email you when it&rsquo;s sent.</p>
          ) : (
            <p className="mt-3 text-body text-soft">No payment was taken.</p>
          )}
        </div>
      )}

      {!cancelled && order.status !== "awaiting_payment" && (
        <div className="mt-10"><OrderTimeline order={order} /></div>
      )}
      {order.status === "with_rider" && order.delivery?.riderFirstName && (
        <p className="mt-6 bg-sage-bg p-4 text-body text-sage">
          {order.delivery.riderFirstName} is on the way
          {order.delivery.riderPhone ? <> · <a href={`tel:${order.delivery.riderPhone}`} className="underline">{order.delivery.riderPhone}</a></> : null}
        </p>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-8">
          <DeliveryBlock order={order} atelierAddress={settings.atelier?.address} />
          {order.deliveryWindow && (
            <div className="text-body">
              <p className="text-meta font-normal text-soft">Delivery window</p>
              <p className="mt-1">{order.deliveryWindow}{order.deliveryDate ? `, ${shortDate(order.deliveryDate)}` : ""}</p>
            </div>
          )}
          <div className="text-body">
            <p className="text-meta font-normal text-soft">Payment</p>
            <p className="mt-1">{PAYMENT_LABEL[order.paymentMethod ?? ""] ?? "—"}{order.paidAt ? `, paid ${shortDate(order.paidAt)}` : ""}</p>
          </div>
          {(order.gift.wrap || order.gift.message) && (
            <div className="text-body">
              <p className="text-meta font-normal text-soft">Gift</p>
              <p className="mt-1">{order.gift.wrap ? "Gift wrapped" : "Not wrapped"}{order.gift.hide_prices ? ", prices hidden" : ""}</p>
              {order.gift.message && <p className="mt-1 italic text-soft">&ldquo;{order.gift.message}&rdquo;</p>}
            </div>
          )}
          <div className="flex flex-wrap items-start gap-3">
            {everPaid && (
              <Button asChild variant="secondary" size="sm"><Link href={`/account/orders/${order.number}/receipt`}>Receipt</Link></Button>
            )}
            <BuyAgain number={order.number} />
            {canReturn && (
              <Button asChild variant="secondary" size="sm"><Link href={`/account/returns/new?order=${order.number}`}>Start a return</Link></Button>
            )}
          </div>
          {openReturn && (
            <p className="text-body">
              Return <Link href={`/account/returns/${openReturn.number}`} className="underline underline-offset-4">{openReturn.number}</Link> is {openReturn.status === "refunded" ? "refunded" : openReturn.status === "declined" ? "declined" : "in progress"}.
            </p>
          )}
          <p className="text-body text-soft">
            Something not right? <Link href={`/contact?order=${order.number}`} className="text-ink underline underline-offset-4">Contact us</Link> with your order number.
          </p>
        </div>
        <OrderLines order={order} />
      </div>
    </>
  );
}
