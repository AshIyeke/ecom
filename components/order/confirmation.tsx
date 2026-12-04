import Link from "next/link";
import { OrderTimeline } from "@/components/order/order-parts";
import { OrderSummaryPanel, deliveryLabelFor } from "@/components/order/order-summary-panel";
import { Countdown } from "@/components/checkout/transfer-parts";
import type { OrderStatus, OrderView } from "@/lib/data/orders";
import type { ProductView } from "@/lib/data/catalogue";
import type { ShopSettings } from "@/lib/data/settings";
import { clock, friendlyTime, naira, shortDate } from "@/lib/format";
import { orderToken } from "@/lib/order-link";

const PAY: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD" };
const btn = "flex h-[52px] items-center justify-center px-7 text-btn-lg";

function Detail({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <p className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase">{label}</p>
      <p className="text-[15px] font-medium">{value}</p>
      <p className="text-[13px] text-soft">{note}</p>
    </div>
  );
}

/**
 * Order confirmation (Figma 200:436 / 201:449, states 201:567, transfer 577:5404).
 * `paid`: thank-you, step line, details, track + keep shopping.
 * `transfer`: "Almost there", the transfer panel (`transfer` slot), waiting step with the hold timer.
 * `confirming`: back from card/USSD before the payment has been confirmed.
 */
export function OrderConfirmation({
  order,
  settings,
  catalogue,
  signedIn,
  mode,
  transfer,
}: {
  order: OrderView;
  settings: ShopSettings;
  catalogue: ProductView[];
  signedIn: boolean;
  mode: "paid" | "transfer" | "confirming";
  transfer?: React.ReactNode;
}) {
  const method = settings.delivery.methods.find((m) => m.id === order.deliveryMethod);
  const cutoff = clock(settings.delivery.same_day_cutoff);
  const pickup = order.deliveryMethod === "pickup";
  const where = settings.atelier?.address ?? "our atelier";
  const town = where.split(",").at(-1)?.trim();
  const slot = method?.window ?? order.deliveryWindow;
  const paid = mode === "paid";
  const far = order.deliveryMethod === "nationwide" || order.deliveryMethod === "worldwide";
  const holdUntil = order.transferAccount?.expiresAt ?? order.expiresAt;

  const expect: Partial<Record<OrderStatus, string>> = {
    paid: "We email you the moment it clears",
    packed: paid ? (order.deliveryMethod === "same-day" ? `Before ${cutoff}` : "Within a working day") : order.deliveryMethod === "same-day" ? `Same day if paid by ${cutoff}` : "Within a working day of paying",
    with_rider: far ? "We send tracking" : "You get the rider's name and number",
    ready_to_collect: "We message you",
    delivered: pickup
      ? "When you collect"
      : order.deliveryMethod === "same-day"
        ? paid
          ? `${friendlyTime(order.paidAt ?? order.placedAt).split(",")[0]}${slot ? `, ${slot}` : ""}`
          : "Today or tomorrow"
        : order.deliveryMethod === "next-day"
          ? `Tomorrow${slot ? `, ${slot}` : ""}`
          : (method?.days ?? ""),
  };
  const lead =
    mode === "transfer" && holdUntil
      ? { label: "Waiting for transfer", note: <Countdown until={holdUntil} /> }
      : mode === "confirming"
        ? { label: "Confirming payment", note: "Usually a few seconds" }
        : undefined;

  const items = order.lines.filter((l) => !l.parentId && !l.isFreeSample).length;
  const next =
    {
      "same-day": `Your order leaves our ${town ?? ""} atelier this afternoon.`,
      "next-day": "Your order goes out with a rider tomorrow.",
      pickup: "We message you as soon as it is ready to collect.",
      nationwide: "We pack it today and send tracking when it ships.",
      worldwide: "We pack it today and send tracking when it ships.",
    }[order.deliveryMethod] ?? "";

  const place = [order.address?.area, order.address?.state ?? order.address?.country].filter(Boolean).join(", ");
  const deliveryNote = [method?.name?.split(",")[0], (paid ? expect.delivered : far ? `${method?.days ?? ""} once paid` : expect.delivered)?.toLowerCase().replace(/^(today|tomorrow), /, "$1 ")]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex flex-col gap-10 px-4 pt-8 pb-14 lg:flex-row lg:items-start lg:gap-24 lg:px-12 lg:pt-18 lg:pb-30">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-3 pb-8 lg:gap-4 lg:pb-10">
          <p className="text-[12px] font-medium tracking-[0.05em] text-caramel uppercase">Order {order.number}</p>
          <h1 className="text-[30px] leading-[1.05] font-light tracking-[-0.01em] uppercase lg:text-[52px]">
            {mode === "paid" ? "Thank you. Your order is in." : mode === "transfer" ? "Almost there. We're waiting for your transfer." : "Almost there. We're confirming your payment."}
          </h1>
          <p className="text-[15px] leading-[1.55] text-soft lg:text-[17px]">
            {mode === "paid" && <>We sent your receipt to {order.email}. {next}</>}
            {mode === "transfer" && (
              <>
                Send {naira(order.total)} from any Nigerian bank to the account in your payment window. Your {items === 1 ? "bottle is" : "bottles are"} held for you
                {holdUntil ? ` until ${friendlyTime(holdUntil).split(", ")[1]}` : ""}.
              </>
            )}
            {mode === "confirming" && <>This usually takes a few seconds and this page updates by itself. If you closed the payment page before paying, your bag is still saved.</>}
          </p>
        </div>

        {transfer}

        <section className="flex flex-col gap-5 border-t border-ink pt-8 pb-10" aria-labelledby="where">
          <h2 id="where" className="text-[18px] font-light uppercase lg:text-[22px]">Where your order is</h2>
          <OrderTimeline order={order} expect={expect} lead={lead} />
        </section>

        <div className="flex flex-col gap-6 border-t border-line py-8 sm:flex-row sm:gap-12">
          {pickup ? <Detail label="Collect from" value={where} note="Bring your order number" /> : <Detail label="Delivering to" value={place || "Your address"} note={deliveryNote} />}
          {paid ? (
            <Detail label="Paid with" value={PAY[order.paymentMethod ?? ""] ?? "Card"} note={`${naira(order.total)} on ${shortDate(order.paidAt ?? order.placedAt).replace(/ \d{4}$/, "")}`} />
          ) : (
            <Detail label="Paying by" value={PAY[order.paymentMethod ?? ""] ?? "Card"} note={`${naira(order.total)}, not received yet`} />
          )}
          <Detail
            label="Updates"
            value={order.whatsappUpdates ? "WhatsApp and email" : "Email"}
            note={!paid ? "We message you when it clears" : pickup ? "We message you when it is ready" : far ? "We send tracking when it ships" : "We message you when the rider leaves"}
          />
        </div>

        <div className="flex flex-col gap-3 pt-2 pb-12 sm:flex-row">
          {paid && (
            <Link href={signedIn ? `/account/orders/${order.number}` : `/track?number=${order.number}&t=${orderToken(order.number)}`} className={`${btn} bg-ink text-on-ink hover:bg-[#33332f]`}>
              Track this order
            </Link>
          )}
          {mode === "confirming" && (
            <Link href="/checkout" className={`${btn} bg-ink text-on-ink hover:bg-[#33332f]`}>
              Try paying again
            </Link>
          )}
          <Link href="/shop" className={`${btn} border border-ink hover:bg-panel`}>
            Keep shopping
          </Link>
        </div>

        {signedIn ? (
          <div className="flex flex-col gap-2 bg-panel p-5 lg:p-7">
            <p className="text-[18px] font-light uppercase lg:text-[20px]">Saved to your account</p>
            <p className="text-[14px] leading-normal text-soft">Track it, reorder or start a return from your orders page.</p>
            <Link href="/account/orders" className="mt-1 self-start text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
              View your orders
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5 bg-peach p-6 sm:flex-row sm:items-center sm:gap-8 lg:p-7">
            <div className="flex flex-1 flex-col gap-1.5">
              <p className="text-[18px] font-light uppercase lg:text-[20px]">Save your details for next time</p>
              <p className="text-[14px] leading-normal text-soft">One click and this order, your address and your samples stay in one place. We use the email you just gave us.</p>
            </div>
            <Link
              href={`/account/sign-in?email=${encodeURIComponent(order.email)}&next=/account/orders/${order.number}`}
              className={`${btn} shrink-0 bg-ink text-on-ink hover:bg-[#33332f]`}
            >
              Create an account
            </Link>
          </div>
        )}
      </div>

      <OrderSummaryPanel
        order={order}
        catalogue={catalogue}
        deliveryLabel={deliveryLabelFor(order.deliveryMethod)}
        totalLabel={paid ? "Paid" : "To pay"}
        className="lg:w-[440px] lg:shrink-0"
        footer={
          <>
            <p>
              Need to change something?{" "}
              <Link href="/contact" className="underline underline-offset-2 hover:text-ink">
                Message us
              </Link>
              {paid ? (order.deliveryMethod === "same-day" ? ` before ${cutoff}` : "") : " before you pay"}.
            </p>
            {paid && signedIn && (
              <Link href={`/account/orders/${order.number}/receipt`} className="self-start text-[11px] font-medium tracking-[0.04em] text-ink uppercase underline underline-offset-2">
                Download receipt
              </Link>
            )}
          </>
        }
      />
    </div>
  );
}
