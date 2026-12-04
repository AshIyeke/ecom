import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser, getRefunds } from "@/lib/data/account";
import { getOrderForViewer, type OrderStatus } from "@/lib/data/orders";
import { getOpenReturnFor } from "@/lib/data/returns";
import { getCatalogue } from "@/lib/data/catalogue";
import { returnWindow } from "@/lib/domain/returns";
import { getSettings } from "@/lib/data/settings";
import { orderToken } from "@/lib/order-link";
import { ItemName, deliveryLabelFor, orderBreakdown } from "@/components/order/order-summary-panel";
import { StepBars } from "@/components/order/order-parts";
import { ProductPhoto } from "@/components/product/product-photo";
import { clock, friendlyTime, naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BuyAgain } from "./buy-again";
import { LineBuyAgain } from "./line-buy-again";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Order ${number.toUpperCase()}`, robots: { index: false } };
}

const PAY: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD" };
const REFUND_TO: Record<string, string> = { card: "the card you paid with", original_method: "the way you paid", bank_transfer: "your bank account", store_credit: "store credit" };
const IN_PROGRESS: OrderStatus[] = ["awaiting_payment", "paid", "packed", "with_rider", "ready_to_collect"];
const eyebrow = "text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
const linkCaps = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft";

/** "Today, 3:20 pm" → "3:20 pm"; other days keep the date. */
const when = (at: string) => friendlyTime(at).replace(/^Today, /, "");
const timeOnly = (at: string) => friendlyTime(at).split(", ").at(-1) ?? "";

type Update = { key: string; title: string; at?: string; note: string; done: boolean };

/** Order detail (Figma 213:831 / 215:664; cancelled 343:2294 / 343:2498). */
export default async function OrderDetailPage({ params }: Props) {
  const { number } = await params;
  await getAccountUser(`/account/orders/${number}`);
  // Without a link token this returns only the shopper's own orders (or any, for staff).
  const [order, settings, catalogue] = await Promise.all([getOrderForViewer(number), getSettings(), getCatalogue()]);
  if (!order) notFound();
  const [refunds, openReturn] = await Promise.all([getRefunds(order.id), getOpenReturnFor(order.id)]);
  const rw = returnWindow(order, settings.returns);
  const canReturn = !openReturn && rw.canReturn;
  const { rows, samples, listSubtotal, saving, savingLabel } = orderBreakdown(order, catalogue);
  const sampleMl = order.lines.find((l) => l.isFreeSample)?.sizeMl;

  const method = settings.delivery.methods.find((m) => m.id === order.deliveryMethod);
  const pickup = order.deliveryMethod === "pickup";
  const far = order.deliveryMethod === "nationwide" || order.deliveryMethod === "worldwide";
  const live = IN_PROGRESS.includes(order.status);
  const cancelled = order.status === "cancelled";
  const at = (s: OrderStatus) => order.events.findLast((e) => e.to === s)?.at ?? (s === "paid" ? order.paidAt : s === "delivered" ? order.deliveredAt : null);
  const cancelledAt = at("cancelled");
  const packedFirst = !!at("packed");
  const slot = method?.window ?? order.deliveryWindow;
  const area = order.address?.area;
  const where = settings.atelier?.address ?? "our atelier";
  const refund = refunds[0];
  const refundDays = refund?.workingDays ?? 5;
  const paidHow = order.paymentMethod ? PAY[order.paymentMethod] ?? order.paymentMethod : null;
  const token = orderToken(order.number);

  const [title, sub] = ((): [string, string] => {
    switch (order.status) {
      case "awaiting_payment":
        return ["Waiting for payment", `We hold your bottles${order.expiresAt ? ` until ${timeOnly(order.expiresAt)}` : ""} while the payment comes through.`];
      case "paid":
        return ["Paid. We're packing it", order.deliveryMethod === "same-day" ? `We pack it before ${clock(settings.delivery.same_day_cutoff)} and it goes out this afternoon.` : "We pack it within a working day and let you know when it leaves."];
      case "packed":
        return ["Packed and sealed", pickup ? "We message you as soon as it is ready to collect." : far ? "It goes to the courier next. We send tracking when it ships." : "It goes out with a rider next."];
      case "with_rider":
        return far
          ? ["On its way", `${method?.days ? `Usually ${method.days}. ` : ""}We sent the courier's tracking by email.`]
          : ["With your rider now", `Arriving today${slot ? ` between ${slot.replace(/ to /, " and ")}` : ""}. The rider calls when at the gate.`];
      case "ready_to_collect":
        return ["Ready to collect", `Collect it from ${where}. Bring your order number.`];
      case "delivered":
        return ["Delivered", `${order.deliveredAt ? `${friendlyTime(order.deliveredAt)}. ` : ""}We hope it wears well.`];
      case "return_requested":
        return ["Return requested", "We review it within a working day and email you the next step."];
      case "returned":
        return ["Return received", "We check the bottle and send your refund."];
      case "refunded":
        return ["Refunded", refund ? `${naira(refund.amount)} went back to ${REFUND_TO[refund.destination] ?? refund.destination}.` : "Your refund is on its way back to you."];
      case "cancelled":
        return [
          "Cancelled",
          `${order.cancelReason && !/^Cancelled/i.test(order.cancelReason) ? `${order.cancelReason}. ` : `This order was cancelled${cancelledAt ? ` at ${timeOnly(cancelledAt)}` : ""}${packedFirst ? "" : ", before we packed it"}. `}${
            order.paidAt ? `${naira(refund?.amount ?? order.total)} goes back to ${REFUND_TO[refund?.destination ?? "card"] ?? "you"} within ${refundDays} working days.` : "No payment was taken."
          }`,
        ];
    }
  })();

  // Order updates, newest first, then the next step still to come (hollow dot).
  const updates: Update[] = [];
  const paidAt = at("paid");
  if (paidAt) updates.push({ key: "paid", title: "Payment received", at: paidAt, note: `${paidHow ?? "Your"} payment confirmed.`, done: true });
  const packedAt = at("packed");
  if (packedAt) updates.push({ key: "packed", title: "Packed and sealed", at: packedAt, note: `Wrapped at the atelier${samples.length ? ", samples" : ""}${order.gift.message ? " and note" : ""} inside.`, done: true });
  const riderAt = at("with_rider");
  if (riderAt) updates.push({ key: "rider", title: far ? "Shipped" : "With your rider", at: riderAt, note: far ? "With the courier. Tracking is in your email." : `${order.delivery?.riderFirstName ?? "Your rider"} has the bag and is on the way${area ? ` to ${area}` : ""}.`, done: true });
  const readyAt = at("ready_to_collect");
  if (readyAt) updates.push({ key: "ready", title: "Ready to collect", at: readyAt, note: `At ${where}.`, done: true });
  const deliveredAt = at("delivered");
  if (deliveredAt) updates.push({ key: "delivered", title: pickup ? "Collected" : "Delivered", at: deliveredAt, note: pickup ? "Collected from the atelier." : "In your hands.", done: true });
  for (const s of ["return_requested", "returned", "refunded"] as const) {
    const t = at(s);
    if (t) updates.push({ key: s, title: { return_requested: "Return requested", returned: "Return received", refunded: "Refunded" }[s], at: t, note: { return_requested: "We review it within a working day.", returned: "Checked in at the atelier.", refunded: refund ? `${naira(refund.amount)} back to ${REFUND_TO[refund.destination] ?? refund.destination}.` : "Refund sent." }[s], done: true });
  }
  if (cancelledAt) updates.push({ key: "cancelled", title: "Cancelled", at: cancelledAt, note: order.paidAt ? `Cancelled before ${packedFirst ? "delivery" : "packing"}. Nothing will be sent.` : "Cancelled before payment. Nothing will be sent.", done: true });
  if (cancelled && refund) updates.push({ key: "refund", title: "Refund started", at: refund.createdAt, note: `${naira(refund.amount)} sent back to ${REFUND_TO[refund.destination] ?? refund.destination}.`, done: true });
  updates.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  const next: Update | null = cancelled
    ? order.paidAt && refund?.status !== "processed"
      ? { key: "next", title: "Refund in your account", note: `Within ${refundDays} working days. We email you when it lands.`, done: false }
      : null
    : order.status === "awaiting_payment"
      ? { key: "next", title: "Payment received", note: "We start packing as soon as it comes through.", done: false }
      : order.status === "paid"
        ? { key: "next", title: "Packed and sealed", note: order.deliveryMethod === "same-day" ? `Before ${clock(settings.delivery.same_day_cutoff)}.` : "Within a working day.", done: false }
        : order.status === "packed"
          ? { key: "next", title: pickup ? "Ready to collect" : far ? "Shipped" : "With your rider", note: pickup ? "We message you." : "You get the rider's name and number.", done: false }
          : order.status === "with_rider" || order.status === "ready_to_collect"
            ? { key: "next", title: pickup ? "Collected" : "Delivered", note: "We will add the time here once the bag is in your hands.", done: false }
            : null;
  // The step still to come sits last on the rail (bottom), as in the design.
  const rail = next ? [...updates, next] : updates;

  const actions = (
    <>
      {order.paidAt && (
        <Link href={`/account/orders/${order.number}/receipt`} className="flex h-[52px] items-center justify-center border border-ink px-5 text-btn-lg hover:bg-panel lg:h-11 lg:text-[12px]">
          Download receipt
        </Link>
      )}
      {order.status === "awaiting_payment" && order.paymentMethod === "bank_transfer" && order.transferAccount ? (
        <Link href={`/checkout/transfer?order=${order.number}&t=${token}`} className="flex h-[52px] items-center justify-center bg-ink px-5 text-btn-lg text-on-ink hover:bg-[#33332f] lg:h-11 lg:text-[12px]">
          See transfer details
        </Link>
      ) : live ? (
        <Link href={`/track?number=${order.number}&t=${token}`} className="flex h-[52px] items-center justify-center bg-ink px-5 text-btn-lg text-on-ink hover:bg-[#33332f] lg:h-11 lg:text-[12px] max-lg:order-first">
          Track order
        </Link>
      ) : (
        <BuyAgain number={order.number} label="Buy these again" className="max-lg:order-first" />
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-10">
      <Link href="/account/orders" className="self-start text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft lg:text-[12px] max-lg:-mt-2 max-lg:text-soft max-lg:no-underline">
        ← All orders
      </Link>

      <div className="-mt-4 flex flex-col gap-4 lg:mt-0 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="flex min-w-0 flex-col gap-2.5">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">
            Order {order.number} · <span className="lg:hidden">{shortDate(order.placedAt)}</span>
            <span className="max-lg:hidden">placed {shortDate(order.placedAt)}, {timeOnly(order.placedAt)}</span>
          </p>
          <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[40px]">{title}</h1>
          <p className="max-w-[690px] text-[14px] lg:text-[15px]">{sub}</p>
          <StepBars order={order} className="pt-2 lg:hidden" />
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 pt-2 lg:flex-row lg:gap-3 lg:pt-0">{actions}</div>
      </div>

      <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          <section aria-labelledby="items">
            <h2 id="items" className="border-ink pb-3 text-[22px] font-light uppercase lg:border-b lg:pb-4">In this order</h2>
            <ul>
              {rows.map((r) => {
                const img = r.product?.image?.url;
                return (
                  <li key={r.key} className={cn("flex items-center gap-3.5 border-b border-line py-4 lg:gap-5 lg:py-5", cancelled && "[&_.dim]:opacity-60")}>
                    <div className="dim relative h-20 w-16 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)] lg:h-27.5 lg:w-22">
                      {img && <ProductPhoto src={img} alt="" fill sizes="88px" className={img.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />}
                    </div>
                    <div className="dim flex min-w-0 flex-1 flex-col gap-1 lg:gap-1.5">
                      <p className="text-[13px] font-light tracking-[0.03em] uppercase lg:text-[14px]">
                        {r.product ? <Link href={`/p/${r.product.slug}`} className="hover:underline"><ItemName row={r} /></Link> : <ItemName row={r} />}
                      </p>
                      <p className="text-[12px] text-soft lg:text-[13px]">{r.detail}</p>
                      {r.setPct ? <p className="text-[12px] text-caramel max-lg:hidden">Layering set, {r.setPct}% off</p> : null}
                      {r.variantId && <span className="lg:hidden"><LineBuyAgain variantId={r.variantId} name={r.name} /></span>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2.5">
                      <p className={cn("tabular text-[14px] lg:text-[15px]", cancelled && "text-soft")}>{naira(r.total)}</p>
                      {r.variantId && <span className="max-lg:hidden"><LineBuyAgain variantId={r.variantId} name={r.name} /></span>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {samples.length > 0 && (
              <p className="pt-3 text-[13px] text-soft lg:pt-4">
                Free samples: {samples.length > 1 ? `${samples.slice(0, -1).join(", ")} and ${samples.at(-1)}` : samples[0]}
                {sampleMl ? `, ${sampleMl} ml each` : ""}.
              </p>
            )}
          </section>

          {rail.length > 0 && (
            <section aria-labelledby="updates">
              <h2 id="updates" className="pb-4 text-[22px] font-light uppercase lg:pb-5">Order updates</h2>
              <ol>
                {rail.map((u, i) => (
                  <li key={u.key} className="flex gap-4 lg:gap-5">
                    <div aria-hidden className="flex w-3 shrink-0 flex-col items-center lg:w-3.5">
                      <span className={cn("size-2.5 shrink-0 rounded-full border lg:size-3", u.done ? "border-ink bg-ink" : "border-ink bg-canvas")} />
                      {i < rail.length - 1 && <span className="w-px flex-1 bg-ink" />}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1 pb-5 lg:pb-7">
                      <div className="flex items-baseline justify-between gap-3 lg:justify-start">
                        <p className={cn("text-[13px] tracking-[0.03em] uppercase lg:text-[14px]", !u.done ? "text-soft" : i === 0 ? "font-medium" : "")}>{u.title}</p>
                        <p className="shrink-0 text-[12px] text-soft lg:text-[13px]">{u.at ? when(u.at) : <span className="lg:hidden">Pending</span>}</p>
                      </div>
                      <p className={cn("text-[14px] max-lg:hidden", !u.done && "text-soft")}>{u.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="-mx-4 flex flex-col gap-4 bg-panel px-4 py-6 lg:mx-0 lg:w-100 lg:shrink-0 lg:gap-6 lg:p-8" aria-label="Order details">
          <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
            <p className={eyebrow}>{pickup ? "Collect from" : cancelled ? "Was delivering to" : "Delivering to"}</p>
            {pickup ? (
              <p className="text-[14px]">{where}</p>
            ) : (
              <>
                <p className="text-[14px]">{[order.firstName, order.lastName].filter(Boolean).join(" ") || "You"}</p>
                <p className="text-[14px] text-soft">{[order.address?.street, order.address?.area, order.address?.state ?? order.address?.country].filter(Boolean).join(", ")}</p>
                {order.address?.landmark && <p className="text-[13px] text-soft">{order.address.landmark}</p>}
              </>
            )}
          </div>
          <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
            <p className={eyebrow}>Delivery</p>
            {cancelled ? (
              <>
                <p className="text-[14px]">Not sent</p>
                <p className="text-[14px] text-soft">Order cancelled before {packedFirst ? "delivery" : "packing"}</p>
              </>
            ) : (
              <>
                <p className="text-[14px]">{method?.name ?? deliveryLabelFor(order.deliveryMethod)}</p>
                <p className="text-[14px] text-soft">
                  {deliveredAt
                    ? `${pickup ? "Collected" : "Delivered"} ${friendlyTime(deliveredAt)}`
                    : order.deliveryMethod === "same-day" && slot
                      ? `Today, ${slot}`
                      : order.deliveryMethod === "next-day" && slot
                        ? `${order.deliveryDate ? shortDate(order.deliveryDate) : "Tomorrow"}, ${slot}`
                        : (method?.days ?? (pickup ? "We message you when it is ready" : ""))}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
            <p className={eyebrow}>Payment</p>
            <p className="text-[14px]">{paidHow ?? "Not chosen"}</p>
            <p className="text-[14px] text-soft">
              {order.paidAt ? `Paid ${cancelled ? timeOnly(order.paidAt) : `${shortDate(order.paidAt)}, ${timeOnly(order.paidAt)}`}${cancelled && refund ? ` · refund started ${timeOnly(refund.createdAt)}` : ""}` : "Not paid"}
            </p>
          </div>
          {(order.gift.wrap || order.gift.message) && (
            <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
              <p className={eyebrow}>Gift</p>
              <p className="text-[14px]">{order.gift.wrap ? "Gift wrapped" : "Not wrapped"}{order.gift.hide_prices ? ", prices hidden" : ""}</p>
              {order.gift.message && <p className="text-[14px] text-soft italic">&ldquo;{order.gift.message}&rdquo;</p>}
            </div>
          )}
          <dl className="flex flex-col gap-2.5 text-[14px] lg:gap-3">
            <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd className="tabular">{naira(listSubtotal)}</dd></div>
            {saving > 0 && <div className="flex justify-between gap-4"><dt>{savingLabel}</dt><dd className="tabular text-caramel">−{naira(saving)}</dd></div>}
            {order.discount > 0 && <div className="flex justify-between gap-4"><dt>Code {order.discountCode}</dt><dd className="tabular text-caramel">−{naira(order.discount)}</dd></div>}
            {order.giftWrap > 0 && <div className="flex justify-between gap-4"><dt>Gift wrap</dt><dd className="tabular">{naira(order.giftWrap)}</dd></div>}
            <div className="flex justify-between gap-4">
              <dt>{deliveryLabelFor(order.deliveryMethod).split(",")[0]}</dt>
              <dd className="tabular">{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd>
            </div>
            <div className="flex items-end justify-between border-t border-ink pt-4">
              <dt className="text-[15px] font-medium tracking-[0.04em] uppercase">{cancelled && order.paidAt ? (refund?.status === "processed" ? "Refunded" : "Refunding") : order.paidAt || order.status !== "awaiting_payment" ? "Total" : "To pay"}</dt>
              <dd className="tabular text-[22px]">{naira(cancelled && refund ? refund.amount : order.total)}</dd>
            </div>
            <p className="-mt-1 text-right text-[12px] text-soft">Includes {naira(order.vatIncluded)} VAT</p>
          </dl>
          <div className="flex flex-col gap-2 pt-2 text-[14px] text-soft">
            <p className={cn(eyebrow, "max-lg:hidden")}>Returns</p>
            {openReturn ? (
              <p>
                Return{" "}
                <Link href={`/account/returns/${openReturn.number}`} className="text-ink underline underline-offset-2">{openReturn.number}</Link>{" "}
                is {openReturn.status === "refunded" ? "refunded" : openReturn.status === "declined" ? "declined" : "in progress"}.
              </p>
            ) : canReturn ? (
              <p className="flex flex-col items-start gap-2">
                {rw.changeOfMindUntil ? `Sealed bottles can come back until ${shortDate(rw.changeOfMindUntil)}.` : "You can still report a problem."}
                <Link href={`/account/returns/new?order=${order.number}`} className={cn(linkCaps, "text-ink")}>Start a return</Link>
              </p>
            ) : cancelled ? (
              <p>Nothing to return. This order never left the atelier.</p>
            ) : live ? (
              <p>You can start a return once the order is delivered.</p>
            ) : (
              <p>{rw.reason ?? "Returns are closed for this order."}</p>
            )}
          </div>
          <p className="flex flex-wrap items-baseline gap-2 text-[14px]">
            Something wrong?
            <Link href={`/contact?order=${order.number}`} className={linkCaps}>Message us</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
