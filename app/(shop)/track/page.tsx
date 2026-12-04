import type { Metadata } from "next";
import Link from "next/link";
import { getOrderForViewer, type OrderStatus } from "@/lib/data/orders";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { createClient } from "@/lib/supabase/server";
import { OrderTimeline } from "@/components/order/order-parts";
import { OrderSummaryPanel, deliveryLabelFor } from "@/components/order/order-summary-panel";
import { clock, friendlyTime, naira } from "@/lib/format";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track an order", description: "Check where your Oud & Origin order is with your order number and the email or phone you paid with." };

const PAY: Record<string, string> = { card: "card", bank_transfer: "bank transfer", ussd: "USSD" };

/** Track an order (Figma 203:464 / 204:477): find form on panel, then status, step line, rider and the order. */
export default async function TrackPage({ searchParams }: { searchParams: Promise<{ number?: string; t?: string }> }) {
  const { number, t } = await searchParams;
  const order = number ? await getOrderForViewer(number, t) : null;

  return (
    <>
      <section className="flex flex-col gap-6 bg-panel px-4 pt-8 pb-10 lg:gap-7 lg:px-12 lg:pt-18 lg:pb-14" aria-labelledby="track-title">
        <div className="flex flex-col gap-3">
          <h1 id="track-title" className="text-[26px] font-light tracking-[0.03em] uppercase lg:text-[36px]">
            <span className="font-semibold">Track</span> an order
          </h1>
          <p className="text-[15px] text-soft lg:text-[16px]">
            Use the order number from your receipt and the email or phone you paid with.
            {!order && (
              <>
                {" "}
                Signed in? Your orders are in{" "}
                <Link href="/account/orders" className="text-ink underline underline-offset-2">
                  your account
                </Link>
                .
              </>
            )}
          </p>
        </div>
        <TrackForm number={order?.number ?? number} />
      </section>
      {order ? <OrderStatusView order={order} /> : <div className="pb-14 lg:pb-30" />}
    </>
  );
}

async function OrderStatusView({ order }: { order: NonNullable<Awaited<ReturnType<typeof getOrderForViewer>>> }) {
  const [settings, catalogue, supabase] = await Promise.all([getSettings(), getCatalogue(), createClient()]);
  const { data: auth } = await supabase.auth.getUser();
  const method = settings.delivery.methods.find((m) => m.id === order.deliveryMethod);
  const where = settings.atelier?.address ?? "our atelier";
  const town = where.split(",").at(-1)?.trim() ?? "the atelier";
  const pickup = order.deliveryMethod === "pickup";
  const far = order.deliveryMethod === "nationwide" || order.deliveryMethod === "worldwide";
  const slot = method?.window ?? order.deliveryWindow;
  const slotText = slot ? slot.replace(/ to /, " and ") : null;
  const rider = order.delivery;
  const place = [order.address?.area, order.address?.state ?? order.address?.country].filter(Boolean).join(", ");
  const delivered = order.events.findLast((e) => e.to === "delivered")?.at ?? order.deliveredAt;

  const headline: Record<OrderStatus, [string, string]> = {
    awaiting_payment: ["Waiting for payment", "We hold your order while the payment comes through. This page shows the new status once it does."],
    paid: ["Paid. We're packing it", order.deliveryMethod === "same-day" ? `We pack it before ${clock(settings.delivery.same_day_cutoff)} and it goes out this afternoon.` : "We pack it within a working day and let you know when it leaves."],
    packed: ["Packed and ready to go", pickup ? "We message you as soon as it is ready to collect." : far ? "It goes to the courier next. We send tracking when it ships." : "It goes out with a rider next. You get their name and number."],
    with_rider: far
      ? ["On its way", `${method?.days ? `Usually ${method.days}. ` : ""}${rider?.trackingUrl ? "Follow it with the courier's tracking link below." : "We send tracking as soon as the courier has it."}`]
      : ["With your rider now", `${slotText ? `Expected between ${slotText} today. ` : ""}Keep your phone close; the rider calls when at the gate.`],
    ready_to_collect: ["Ready to collect", `Collect it from ${where}. Bring your order number.`],
    delivered: ["Delivered", `${delivered ? `${friendlyTime(delivered)}. ` : ""}We hope it wears well. Something not right? Returns are open for sealed bottles.`],
    return_requested: ["Return requested", "We review it within a working day and email you the next step."],
    returned: ["Return received", "We check the bottle and send your refund."],
    refunded: ["Refunded", "Your refund is on its way back to you."],
    cancelled: ["Cancelled", `${order.cancelReason ?? "This order was cancelled."} Nothing more to do.`],
  };
  const [title, sub] = headline[order.status];

  const expect: Partial<Record<OrderStatus, string>> = {
    packed: order.deliveryMethod === "same-day" ? `Before ${clock(settings.delivery.same_day_cutoff)}` : "Within a working day",
    with_rider: far ? "We send tracking" : "You get the rider's name and number",
    ready_to_collect: "We message you",
    delivered: pickup ? "When you collect" : order.deliveryMethod === "same-day" && slot ? `Expected ${slot}` : order.deliveryMethod === "next-day" ? `Tomorrow${slot ? `, ${slot}` : ""}` : (method?.days ?? ""),
  };
  const reached: Partial<Record<OrderStatus, (at: string) => string>> = {
    with_rider: (at) => (far ? `Shipped ${friendlyTime(at)}` : `Left ${town} at ${friendlyTime(at).split(", ")[1]}`),
  };
  const digits = rider?.riderPhone?.replace(/\D/g, "");
  const wa = digits ? (digits.startsWith("0") ? `234${digits.slice(1)}` : digits) : null;

  return (
    <div className="flex flex-col gap-10 px-4 pt-8 pb-14 lg:flex-row lg:items-start lg:gap-24 lg:px-12 lg:pt-16 lg:pb-30" aria-live="polite">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-3 pb-8 lg:pb-9">
          <p className="text-[12px] font-medium tracking-[0.05em] text-caramel uppercase">
            Order {order.number} · {[method?.name?.split(",")[0], pickup ? null : order.address?.area].filter(Boolean).join(", ")}
          </p>
          <h2 className="text-[30px] leading-[1.05] font-light tracking-[-0.01em] uppercase lg:text-[52px]">{title}</h2>
          <p className="text-[15px] leading-[1.55] text-soft lg:text-[17px]">{sub}</p>
        </div>

        {order.status !== "cancelled" && order.status !== "awaiting_payment" && (
          <div className="border-t border-ink pt-8 pb-10">
            <OrderTimeline order={order} expect={expect} reached={reached} />
          </div>
        )}

        {order.status === "with_rider" && !far && rider?.riderFirstName && (
          <div className="flex flex-col gap-5 bg-peach p-6 sm:flex-row sm:items-center sm:gap-6 lg:p-7">
            <div className="flex flex-1 flex-col gap-1.5">
              <p className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase">Your rider</p>
              <p className="text-[20px] font-medium">{rider.riderFirstName}</p>
              <p className="text-[14px] leading-normal text-soft">The rider asks for the last 4 digits of your order number.</p>
            </div>
            {rider.riderPhone && (
              <div className="flex gap-2.5">
                <a href={`tel:${rider.riderPhone}`} className="flex h-[52px] flex-1 items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">
                  Call rider
                </a>
                {wa && (
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="flex h-[52px] flex-1 items-center justify-center border border-ink px-7 text-btn-lg hover:bg-canvas">
                    WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {order.status === "with_rider" && far && rider?.trackingUrl && (
          <a href={rider.trackingUrl} target="_blank" rel="noreferrer" className="flex h-[52px] items-center justify-center self-start bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">
            Courier tracking
          </a>
        )}

        <div className="flex flex-col gap-3 pt-7 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <p className="text-[14px] text-soft">
            {order.status === "with_rider" && !far
              ? "Not home? Message us before the rider arrives and we will rearrange the time."
              : order.status === "delivered"
                ? "Questions about how it wears, or a return? We are happy to help."
                : "Need to change something? Message us and we will sort it out."}
          </p>
          <Link href="/contact" className="shrink-0 text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
            Message the shop
          </Link>
        </div>
      </div>

      <OrderSummaryPanel
        order={order}
        catalogue={catalogue}
        deliveryLabel={deliveryLabelFor(order.deliveryMethod)}
        title="In this order"
        prices={false}
        samplesLabel={(() => { const n = order.lines.filter((l) => l.isFreeSample).length; return `Plus ${n} free sample${n === 1 ? "" : "s"}`; })()}
        className="lg:w-[440px] lg:shrink-0"
        footer={
          <>
            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] font-medium tracking-[0.05em] uppercase">{pickup ? "Collect from" : "Delivering to"}</p>
              <p className="text-[15px] font-medium text-ink">{pickup ? where : place || "Your address"}</p>
              <p>
                {order.paidAt ? `Paid ${naira(order.total)}${order.paymentMethod ? ` by ${PAY[order.paymentMethod] ?? order.paymentMethod}` : ""}` : `${naira(order.total)}, not paid yet`}
              </p>
            </div>
            {auth.user && (
              <Link href={`/account/orders/${order.number}/receipt`} className="self-start text-[11px] font-medium tracking-[0.04em] text-ink uppercase underline underline-offset-2">
                View receipt
              </Link>
            )}
          </>
        }
      />
    </div>
  );
}
