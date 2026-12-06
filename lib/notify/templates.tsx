import "server-only";

import * as React from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getOrderForSystem, type OrderView } from "@/lib/data/orders";
import { getSettings, type ShopSettings } from "@/lib/data/settings";
import { getCatalogue, getProductBySlug } from "@/lib/data/catalogue";
import { orderToken, siteUrl } from "@/lib/order-link";
import { contactLinks } from "@/lib/contact-links";
import { ADMIN_NAV } from "@/lib/admin/nav";
import { clock, naira, shortDate, sizeLabel } from "@/lib/format";
import { orderBreakdown, type Row } from "@/components/order/order-summary-panel";
import {
  CodeBox, Cta, EmailLayout, H1, Heading, Info, Lead, LinkRows, Lines, Note, Panel, Photo, Steps, Totals,
  type EmailLine, type LinkRow, type Shop, type Step,
} from "@/emails/components";

export type OutboxRow = {
  id: string;
  template: string;
  channel: "email" | "sms" | "whatsapp";
  to_address: string;
  user_id: string | null;
  order_id: string | null;
  payload: Record<string, unknown>;
};

export type Rendered = { subject: string; element: React.ReactElement; text: string } | { skip: string };
type Ctx = { row: OutboxRow; settings: ShopSettings; baseSubject: string; shop: Shop };
type Template = (ctx: Ctx) => Promise<Rendered>;
type Order = OrderView & { userId: string | null };

const PAID_BY: Record<string, string> = { card: "Paid by card", bank_transfer: "Paid by bank transfer", ussd: "Paid by USSD" };
const DELIVERY_LINE: Record<string, string> = {
  "same-day": "Same-day delivery",
  "next-day": "Next-day delivery",
  pickup: "Pick up at the atelier",
  nationwide: "Nationwide delivery",
  worldwide: "Worldwide delivery",
};
const REFUND_TO: Record<string, string> = { card: "your card", original_method: "the way you paid", bank_transfer: "your bank account", store_credit: "store credit" };
const ORDER_REASON = "You get this email because you placed an order. Order emails always send; offers can be turned off in Email settings.";
const LAGOS = "Africa/Lagos";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** "12:41 pm", "2 pm" in Lagos time. */
export function at(v: string | Date | null | undefined) {
  if (!v) return "";
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: LAGOS })
    .format(new Date(v))
    .replace(/\s?([ap])m$/i, " $1m")
    .replace(":00 ", " ");
}

/** The time on the same day, otherwise "1 Dec". */
function when(v: string | null | undefined) {
  if (!v) return "";
  const day = (x: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "short", timeZone: LAGOS }).format(x);
  return day(new Date(v)) === day(new Date()) ? at(v) : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: LAGOS }).format(new Date(v));
}

const abs = (url: string | null | undefined) => (!url ? null : url.startsWith("http") ? url : `${siteUrl()}${url}`);
const lastEvent = (o: OrderView, status: string) => [...o.events].reverse().find((e) => e.to === status)?.at ?? null;
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");

async function orderFor(row: OutboxRow) {
  const number = String(row.payload.number ?? row.payload.order_number ?? "");
  return number ? getOrderForSystem(number) : null;
}

/** Where the shopper can see the order: their account, or the signed guest link. */
function orderUrl(o: Order) {
  return o.userId ? `${siteUrl()}/account/orders/${o.number}` : `${siteUrl()}/order/${o.number}/thanks?t=${orderToken(o.number)}`;
}
function trackUrl(o: Order) {
  return `${siteUrl()}/track?number=${o.number}&t=${orderToken(o.number)}`;
}

function method(o: OrderView, s: ShopSettings) {
  return s.delivery?.methods?.find((m) => m.id === o.deliveryMethod);
}

/** "50 ml, layering set, 10% off", "250 ml body mist". */
function detailOf(r: Row) {
  const [size, qty] = r.detail.split(" · ");
  return [
    size && (r.product?.type === "body_mist" ? `${size} body mist` : size),
    qty && qty !== "Qty 1" ? qty.replace("Qty ", "× ") : null,
    r.setPct ? `layering set, ${r.setPct}% off` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

/** Item rows with photos (sets as their parts), the samples line and the totals. */
async function itemsOf(o: OrderView, s: ShopSettings, opts: { totalLabel?: string; prices?: boolean } = {}) {
  const catalogue = await getCatalogue();
  const b = orderBreakdown(o, catalogue);
  const prices = opts.prices !== false && !o.gift.hide_prices;
  const lines: EmailLine[] = b.rows.map((r) => ({
    name: r.name,
    detail: detailOf(r),
    amount: prices ? naira(r.total) : "",
    image: abs(r.product?.image?.url),
    href: r.product ? `${siteUrl()}/p/${r.product.slug}` : undefined,
  }));
  const ml = s.samples?.size_ml ?? 2;
  const samples = b.samples.length ? `Free samples: ${and(b.samples)}, ${ml} ml${b.samples.length > 1 ? " each" : ""}.` : null;
  const rows: [string, string][] = [["Subtotal", naira(b.listSubtotal)]];
  if (b.saving > 0) rows.push([b.savingLabel, `−${naira(b.saving)}`]);
  if (o.discount > 0) rows.push([`Code${o.discountCode ? ` ${o.discountCode}` : ""}`, `−${naira(o.discount)}`]);
  rows.push([DELIVERY_LINE[o.deliveryMethod] ?? "Delivery", o.deliveryFee === 0 ? "Free" : naira(o.deliveryFee)]);
  if (o.giftWrap > 0) rows.push(["Gift wrap", naira(o.giftWrap)]);
  const total: [string, string] = [opts.totalLabel ?? PAID_BY[o.paymentMethod ?? ""] ?? "Total", naira(o.total)];
  const block = (
    <>
      <Lines lines={lines} />
      {samples && <Note style={{ margin: "16px 0 0" }}>{samples}</Note>}
      {prices && <Totals rows={rows} total={total} />}
    </>
  );
  return { block, lines };
}

function addressLine(o: OrderView, s: ShopSettings) {
  if (o.deliveryMethod === "pickup") return s.atelier?.address ?? "The atelier";
  const a = o.address ?? {};
  return [o.firstName, a.street, a.area, a.state ?? a.country].filter(Boolean).join(", ");
}

/** Four steps: done ones carry the time they happened, the rest what to expect (Figma 515:142). */
function stepsOf(o: OrderView, s: ShopSettings, opts: { waiting?: boolean } = {}): Step[] {
  const m = method(o, s);
  const cut = clock(s.delivery?.same_day_cutoff);
  const pickup = o.deliveryMethod === "pickup";
  const courier = o.deliveryMethod === "nationwide" || o.deliveryMethod === "worldwide";
  // A later step implies the earlier ones (older orders don't hold every event).
  const done = lastEvent(o, "delivered") ?? o.deliveredAt ?? (["delivered", "return_requested", "returned", "refunded"].includes(o.status) ? "" : null);
  const out = lastEvent(o, pickup ? "ready_to_collect" : "with_rider") ?? (done !== null || o.status === "with_rider" || o.status === "ready_to_collect" ? "" : null);
  const packed = lastEvent(o, "packed") ?? (out !== null || o.status === "packed" ? "" : null);
  const paid: Step = { label: "Paid", note: o.paidAt ? when(o.paidAt) : "When it clears", done: !!o.paidAt };
  const pack: Step = { label: "Packed", note: packed !== null ? when(packed) : o.deliveryMethod === "same-day" && cut ? `Before ${cut}` : "Within a day", done: packed !== null };
  const leave: Step = {
    label: pickup ? "Ready" : courier ? "With courier" : "With rider",
    note: out !== null ? when(out) : pickup ? "We email you" : courier ? "Tracked" : o.deliveryMethod === "same-day" ? "Same day" : "Next day",
    done: out !== null,
  };
  const end: Step = { label: pickup ? "Collected" : "Delivered", note: done !== null ? when(done) : pickup ? "At the atelier" : m?.window ?? m?.days ?? o.deliveryWindow ?? "", done: done !== null };
  if (opts.waiting) return [{ label: "Waiting", note: o.expiresAt ? `Until ${at(o.expiresAt)}` : null, done: true }, paid, pack, end];
  return [paid, pack, leave, end];
}

/** Plain-text twin for clients that show text only (and spam filters). */
function text(...parts: (string | null | undefined | false)[]) {
  return parts.filter(Boolean).join("\n\n") + "\n\nOUD & ORIGIN, Lagos";
}

function subjectFor(base: string, o?: { number: string } | null) {
  return o ? `${base} · ${o.number}` : base;
}

function hours(s: ShopSettings) {
  const h = s.atelier?.hours;
  return h ? `Mon to Fri ${h.mon_fri}, Sat ${h.sat}, Sun ${h.sun}.` : null;
}

// ---------------------------------------------------------------------------
// Customer: order journey (Figma Order updates 515:82, Bank transfer 579:*)
// ---------------------------------------------------------------------------

/** Waiting for your transfer (Figma 579:164). */
const awaitingTransfer: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (o.status !== "awaiting_payment") return { skip: `order is ${o.status}` };
  const url = `${siteUrl()}/checkout/transfer?order=${o.number}&t=${orderToken(o.number)}`;
  const until = o.expiresAt ? at(o.expiresAt) : null;
  const items = await itemsOf(o, settings, { totalLabel: "To pay by transfer" });
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Transfer ${naira(o.total)} to finish order ${o.number}${until ? ` by ${until}` : ""}.`} shop={shop} reason={ORDER_REASON}>
        <H1>{o.firstName ? `${o.firstName}, your` : "Your"} bottles are held{until ? ` until ${until}` : ""}.</H1>
        <Lead>Send {naira(o.total)} from any Nigerian bank to the account in your payment window, with {o.number} as the narration. Closed the window? The button below opens it again.</Lead>
        <Steps steps={stepsOf(o, settings, { waiting: true })} />
        <Cta href={url} link={{ href: orderUrl(o), label: "See your order" }}>Reopen payment window</Cta>
        <Heading>In this order</Heading>
        {items.block}
        <Info items={[[o.deliveryMethod === "pickup" ? "Collecting from" : "Delivering to", addressLine(o, settings)]]} />
        <Note>Want to pay by card instead, or change something? Reply{until ? ` before ${until}` : ""} and we&rsquo;ll sort it.</Note>
      </EmailLayout>
    ),
    text: text(`Order ${o.number}: transfer ${naira(o.total)}${until ? ` by ${until}` : ""}.`, url),
  };
};

/** Pay by link (Figma 441:67): an order staff took on WhatsApp or by phone, waiting for the shopper to pay. */
const paymentLink: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (o.status !== "awaiting_payment") return { skip: `order is ${o.status}` };
  const url = `${siteUrl()}/pay/${o.number}?t=${orderToken(o.number)}`;
  const until = o.expiresAt ? at(o.expiresAt) : null;
  const items = await itemsOf(o, settings, { totalLabel: "To pay" });
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Pay ${naira(o.total)} for order ${o.number}${until ? ` by ${until}` : ""} to keep your bottles.`} shop={shop} reason={ORDER_REASON}>
        <H1>{o.firstName ? `${o.firstName}, thank` : "Thank"} you for your order.</H1>
        <Lead>We&rsquo;re keeping it for you{until ? ` until ${until}` : ""}. Pay by card or bank transfer; there&rsquo;s nothing to fill in.</Lead>
        <Cta href={url} link={{ href: orderUrl(o), label: "See your order" }}>{`Pay ${naira(o.total)}`}</Cta>
        <Heading>In this order</Heading>
        {items.block}
        <Info items={[[o.deliveryMethod === "pickup" ? "Collecting from" : "Delivering to", addressLine(o, settings)]]} />
      </EmailLayout>
    ),
    text: text(`Order ${o.number}: pay ${naira(o.total)}${until ? ` by ${until}` : ""}.`, url),
  };
};

/** Order confirmed (515:131), or Transfer received (579:1028) when paid by bank transfer. */
const orderConfirmed: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const transfer = o.paymentMethod === "bank_transfer";
  const m = method(o, settings);
  const cut = settings.delivery?.same_day_cutoff;
  const paidClock = o.paidAt ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: LAGOS }).format(new Date(o.paidAt)) : null;
  const beforeCut = !!(paidClock && cut && paidClock < cut);
  const where = o.address?.state ?? o.address?.country ?? "you";
  const between = (w: string | undefined, fallback: string) => (w ?? fallback).replace(" to ", " and ");
  const plan: Record<string, string> = {
    "same-day": `It leaves with ${beforeCut ? "today’s" : "tomorrow’s"} same-day riders and reaches you between ${between(m?.window, "5 pm to 9 pm")}.`,
    "next-day": `A rider brings it the next day, between ${between(m?.window, "10 am to 6 pm")}.`,
    nationwide: `We send it to ${where} by tracked courier, ${m?.days ?? "2 to 4 working days"}. You get a tracking link when it leaves.`,
    worldwide: `We send it to ${where} by courier, ${m?.days ?? "5 to 10 working days"}.`,
    pickup: "We email you the moment it’s ready to collect at the atelier.",
  };
  const next = plan[o.deliveryMethod] ?? "";
  const items = await itemsOf(o, settings);
  const lead = transfer
    ? `${naira(o.total)} arrived${o.paidAt ? ` at ${at(o.paidAt)}` : ""}. We pack your order within a working day. ${next}`
    : `We’re packing it at the atelier now. ${next}`;
  const sameDayEdit = o.deliveryMethod === "same-day" && beforeCut && cut;
  return {
    subject: transfer ? `Your transfer is in · ${o.number}` : subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Paid ${naira(o.total)}. ${next}`} shop={shop} reason={ORDER_REASON}>
        <H1>
          {o.firstName ? `Thank you, ${o.firstName}. ` : "Thank you. "}
          {transfer ? "Your transfer is in." : "Your order is in."}
        </H1>
        <Lead>{lead}</Lead>
        <Steps steps={stepsOf(o, settings)} />
        <Cta href={trackUrl(o)} link={{ href: orderUrl(o), label: "View your order" }}>Track your order</Cta>
        <Heading>In this order</Heading>
        {items.block}
        {(o.gift.wrap || o.gift.message) && (
          <Panel title={o.gift.wrap ? "Gift wrapped" : "A gift"}>
            {[o.gift.message ? `Card: “${o.gift.message}”` : "", o.gift.hide_prices ? "Prices are left off the note." : ""].filter(Boolean).join(" ") || undefined}
          </Panel>
        )}
        <Info items={[[o.deliveryMethod === "pickup" ? "Collecting from" : "Delivering to", addressLine(o, settings)]]} />
        <Note>Need to change something? {sameDayEdit ? `Reply before ${clock(cut)} and we’ll sort it before it’s packed.` : "Reply before we pack it and we’ll sort it."}</Note>
      </EmailLayout>
    ),
    text: text(`Order ${o.number} is in: ${naira(o.total)} paid.`, next, orderUrl(o)),
  };
};

const orderPacked: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const items = await itemsOf(o, settings, { prices: false });
  const courier = o.deliveryMethod === "nationwide" || o.deliveryMethod === "worldwide";
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Order ${o.number} is packed and every seal checked.`} shop={shop} reason={ORDER_REASON}>
        <H1>Packed and checked{o.firstName ? `, ${o.firstName}` : ""}.</H1>
        <Lead>Every seal is checked and your bag is closed. We email again when {courier ? "the courier collects it, with a tracking link" : "the rider sets off, with their name"}.</Lead>
        <Steps steps={stepsOf(o, settings)} />
        <Cta href={trackUrl(o)} link={{ href: orderUrl(o), label: "View your order" }}>Track your order</Cta>
        <Heading>In the bag</Heading>
        {items.block}
        <Info items={[["Delivering to", addressLine(o, settings)]]} />
      </EmailLayout>
    ),
    text: text(`Order ${o.number} is packed.`, trackUrl(o)),
  };
};

/** Your order is on the way (515:341). */
const outForDelivery: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const rider = o.delivery?.riderFirstName;
  const left = lastEvent(o, "with_rider");
  const m = method(o, settings);
  const expect = m?.window ? ` Expect them between ${m.window.replace(" to ", " and ")}.` : m?.days ? ` It takes ${m.days}.` : "";
  const items = await itemsOf(o, settings, { prices: false });
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`${rider ?? "Your rider"} has order ${o.number}.${expect}`} shop={shop} reason={ORDER_REASON}>
        <H1>Your order is on the way</H1>
        <Lead>
          {rider ? `${rider} left the atelier` : "Your order left the atelier"}
          {left ? ` at ${at(left)}` : ""}
          {o.address?.area ? ` and is heading to ${o.address.area}` : ""}.{expect}
        </Lead>
        <Steps steps={stepsOf(o, settings)} />
        {rider && (
          <Panel title={`Your rider is ${rider}`}>
            {`${o.delivery?.riderPhone ? `Call or text ${o.delivery.riderPhone} if you need them. ` : ""}They ask for the last 4 digits of your order number before handing it over.`}
          </Panel>
        )}
        <Cta href={o.delivery?.trackingUrl ?? trackUrl(o)} link={{ href: `${siteUrl()}/contact?order=${o.number}`, label: "Not home? Message us before they arrive" }}>
          Track your order
        </Cta>
        <Heading>In the bag</Heading>
        {items.block}
        <Info items={[["Delivering to", addressLine(o, settings)]]} />
      </EmailLayout>
    ),
    text: text(`Order ${o.number} is on its way${rider ? ` with ${rider}${o.delivery?.riderPhone ? ` (${o.delivery.riderPhone})` : ""}` : ""}.`, trackUrl(o)),
  };
};

/** Delivered (515:525). */
const orderDelivered: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const rider = o.delivery?.riderFirstName;
  const time = o.deliveredAt ?? lastEvent(o, "delivered");
  const items = await itemsOf(o, settings);
  const returnsUrl = o.userId ? `${siteUrl()}/account/returns/new?order=${o.number}` : `${siteUrl()}/returns`;
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Order ${o.number} is with you.`} shop={shop} reason={ORDER_REASON}>
        <H1>Delivered. Enjoy it{o.firstName ? `, ${o.firstName}` : ""}.</H1>
        <Lead>
          {rider ? `${rider} handed over your bag` : "Your bag was handed over"}
          {time ? ` at ${at(time)}` : ""}. If anything isn&rsquo;t right, tell us within {settings.returns?.damage_report_hours ?? 48} hours; sealed bottles can come back within {settings.returns?.window_days ?? 14} days.
        </Lead>
        <Steps steps={stepsOf(o, settings)} />
        <Cta href={orderUrl(o)} link={{ href: returnsUrl, label: "Something not right? Start a return" }}>View your order</Cta>
        <Heading>You received</Heading>
        {items.block}
        <Note>In a few days we&rsquo;ll ask how they wear. Short reviews help other shoppers in Lagos choose.</Note>
      </EmailLayout>
    ),
    text: text(`Order ${o.number} has been delivered.`, orderUrl(o)),
  };
};

/** Ready to collect (515:697). */
const readyToCollect: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const address = settings.atelier?.address ?? "the atelier";
  const city = settings.store?.city ?? "Lagos";
  const items = await itemsOf(o, settings, { totalLabel: PAID_BY[o.paymentMethod ?? ""] ?? "Paid" });
  const names = items.lines.map((l) => l.name);
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Oud & Origin, ${address}, ${city}`)}`;
  const h = hours(settings);
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Order ${o.number} is waiting at the atelier.`} shop={shop} reason={ORDER_REASON}>
        <H1>Ready to collect{o.firstName ? `, ${o.firstName}` : ""}</H1>
        <Lead>
          {and(names) || "Your order"} {names.length > 1 ? "are" : "is"} wrapped and waiting at the atelier on {address}. Show this email or your order number at the counter.
        </Lead>
        <Photo src={`${siteUrl()}/images/email/ready-to-collect.jpg`} />
        <Info items={[["Where", `${address}, ${city}`], ...(h ? ([["When", h]] as [string, string][]) : [])]} />
        <Cta href={maps} link={{ href: orderUrl(o), label: "View your order" }}>Get directions</Cta>
        <Heading>In this order</Heading>
        {items.block}
      </EmailLayout>
    ),
    text: text(`Order ${o.number} is ready to collect at ${address}.`, orderUrl(o)),
  };
};

/** Cancelled and refunded (515:852), or Hold ended (579:1241) when an unpaid order runs out of time. */
const orderCancelled: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (o.cancelReason === "Replaced by a new checkout") return { skip: "superseded by a new checkout" };
  const wasPaid = row.payload.was_paid === true || !!o.paidAt;

  if (!wasPaid) {
    const items = await itemsOf(o, settings, { totalLabel: "Not paid" });
    return {
      subject: `Your hold has ended · ${o.number}`,
      element: (
        <EmailLayout preview={`We didn’t see ${naira(o.total)} in time, so the bottles went back on the shelf.`} shop={shop} reason={ORDER_REASON}>
          <H1>Your hold has ended{o.firstName ? `, ${o.firstName}` : ""}.</H1>
          <Lead>
            We didn&rsquo;t see {naira(o.total)}
            {o.expiresAt ? ` by ${at(o.expiresAt)}` : " in time"}, so {and(items.lines.map((l) => l.name)) || "your bottles"} went back on the shelf. If you did send money, we refund it in full. You don&rsquo;t need to do anything.
          </Lead>
          <Cta href={`${siteUrl()}/bag`} link={{ href: orderUrl(o), label: "See what happened" }}>Order them again</Cta>
          <Heading>What was held</Heading>
          {items.block}
          <Info items={[["Was going to", addressLine(o, settings)]]} />
          <Note>Want a different size, or to pay by card? Reply to this email and we&rsquo;ll help.</Note>
        </EmailLayout>
      ),
      text: text(`Order ${o.number}: the hold has ended and nothing was taken.`, `${siteUrl()}/bag`),
    };
  }

  const cancelledAt = lastEvent(o, "cancelled");
  const card = o.paymentMethod === "card";
  const items = await itemsOf(o, settings, { prices: false });
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Order ${o.number} is cancelled. ${naira(o.total)} is coming back to you.`} shop={shop} reason={ORDER_REASON}>
        <H1>Your order is cancelled</H1>
        <Lead>
          {o.number} was cancelled{cancelledAt ? ` at ${at(cancelledAt)}` : ""}
          {o.cancelReason ? ` (${o.cancelReason.replace(/\.$/, "")})` : ""}, before we packed it. Nothing will be sent.
        </Lead>
        <Panel title={`${naira(o.total)} is on its way back`}>
          {`The refund goes to ${card ? "the card you paid with" : "the way you paid"}. Banks take up to ${settings.returns?.refund_working_days ?? 5} working days. We’ll email you when it’s sent.`}
        </Panel>
        <Cta href={orderUrl(o)}>View your order</Cta>
        <Heading>What you ordered</Heading>
        {items.block}
        <Totals rows={[]} total={[card ? "Refunding to your card" : "Refunding", naira(o.total)]} />
      </EmailLayout>
    ),
    text: text(`Order ${o.number} is cancelled.`, `${naira(o.total)} is coming back to you.`),
  };
};

const refundSent: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const { data: refunds } = await supabaseAdmin
    .from("refunds")
    .select("amount_ngn, destination, working_days, store_credit_code")
    .eq("order_id", o.id)
    .order("created_at", { ascending: false })
    .limit(1);
  const r = refunds?.[0];
  const amount = r?.amount_ngn ?? o.total;
  const credit = r?.destination === "store_credit" ? r.store_credit_code : null;
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`${naira(amount)} is on its way back to you.`} shop={shop} reason={ORDER_REASON}>
        <H1>{naira(amount)} is on its way back</H1>
        <Lead>
          {o.firstName ? `${o.firstName}, we’ve` : "We’ve"} sent {naira(amount)} for {o.number} to {REFUND_TO[r?.destination ?? "original_method"] ?? "you"}.
          {credit ? " Use the code below at checkout." : ` Banks usually show it within ${r?.working_days ?? settings.returns?.refund_working_days ?? 5} working days.`}
        </Lead>
        {credit && <CodeBox code={credit} />}
        <Cta href={orderUrl(o)}>View your order</Cta>
      </EmailLayout>
    ),
    text: text(`Refund of ${naira(amount)} for ${o.number} is on its way.`, credit ? `Store credit code: ${credit}` : null),
  };
};

// ---------------------------------------------------------------------------
// Customer: returns
// ---------------------------------------------------------------------------

function returnTemplate(kind: "approved" | "received" | "refunded"): Template {
  return async ({ row, settings, baseSubject, shop }) => {
    const { data: rt } = await supabaseAdmin
      .from("returns")
      .select("number, method, drop_off_by, pickup_at, refund_ngn, refund_to, orders ( number, first_name, user_id )")
      .eq("id", String(row.payload.return_id ?? ""))
      .maybeSingle();
    if (!rt) return { skip: "return not found" };
    const name = rt.orders?.first_name ? `, ${rt.orders.first_name}` : "";
    const url = rt.orders?.user_id ? `${siteUrl()}/account/returns/${rt.number}` : `${siteUrl()}/returns`;
    const heading = kind === "approved" ? `Your return is approved${name}` : kind === "received" ? `We have your return${name}` : `Your return is refunded${name}`;
    const body =
      kind === "approved"
        ? rt.method === "atelier"
          ? `Bring the sealed bottle to the atelier${rt.drop_off_by ? ` by ${shortDate(rt.drop_off_by)}` : ""}, with the return number ${rt.number}.`
          : `A rider will collect it${rt.pickup_at ? ` on ${shortDate(rt.pickup_at)} at ${at(rt.pickup_at)}` : " soon; we’ll confirm the time"}. Keep it sealed and in its box.`
        : kind === "received"
          ? `Return ${rt.number} has arrived and we’re checking it. We refund ${rt.refund_ngn ? naira(rt.refund_ngn) : "you"} once it passes.`
          : `We’ve refunded ${rt.refund_ngn ? naira(rt.refund_ngn) : "your return"} to ${REFUND_TO[rt.refund_to] ?? "you"}. Banks usually show it within ${settings.returns?.refund_working_days ?? 5} working days.`;
    const h = hours(settings);
    return {
      subject: `${baseSubject} · ${rt.number}`,
      element: (
        <EmailLayout preview={body} shop={shop} reason={ORDER_REASON}>
          <H1>{heading}</H1>
          <Lead>{body}</Lead>
          {kind === "approved" && rt.method === "atelier" && (
            <Info items={[["Where", settings.atelier?.address ?? "The atelier"], ...(h ? ([["When", h]] as [string, string][]) : [])]} />
          )}
          <Cta href={url}>See your return</Cta>
        </EmailLayout>
      ),
      text: text(heading, body, url),
    };
  };
}

// ---------------------------------------------------------------------------
// Customer: account, newsletter, alerts, follow-ups
// ---------------------------------------------------------------------------

function visitRow(s: ShopSettings): LinkRow {
  return { title: "Visit the atelier", text: `${s.atelier?.address ?? "Awolowo Road, Ikoyi"}. Smell before you buy`, href: `${siteUrl()}/about#visit` };
}
function quizRow(s: ShopSettings): LinkRow {
  const n = s.finder?.questions?.length ?? 5;
  return { title: "Take the scent quiz", text: `${n} questions, about two minutes`, href: `${siteUrl()}/finder` };
}
const discoveryRow: LinkRow = { title: "Try the discovery set", text: "Samples first, credited to a full bottle", href: "/discovery" };

/** Welcome (599:711). */
const welcome: Template = async ({ row, settings, baseSubject, shop }) => {
  const name = typeof row.payload.first_name === "string" ? row.payload.first_name : null;
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="Your orders, saved bottles and scent profile now live in one place." shop={shop} reason="You get this email because you made an account. Offers can be turned off in Email settings.">
        <H1>Welcome{name ? `, ${name}` : ""}. Your account is ready.</H1>
        <Lead>Your orders, saved bottles and scent profile now live in one place. Sign in any time with a code sent to this email; there is no password to remember.</Lead>
        <LinkRows rows={[quizRow(settings), { ...discoveryRow, href: `${siteUrl()}/discovery` }, visitRow(settings)]} />
        <Cta href={`${siteUrl()}/account`}>See your account</Cta>
      </EmailLayout>
    ),
    text: text("Your Oud & Origin account is ready.", `${siteUrl()}/account`),
  };
};

const newsletterConfirm: Template = async ({ row, settings, baseSubject, shop }) => {
  const token = String(row.payload.token ?? "");
  if (!token) return { skip: "no token" };
  const url = `${siteUrl()}/newsletter/confirm?token=${token}`;
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="One tap to confirm the letter." shop={shop} links="none" reason="You get this email because this address was entered in our newsletter form. Ignore it and nothing more is sent.">
        <H1>One tap to confirm.</H1>
        <Lead>Confirm and we write {settings.newsletter?.frequency ?? "once a month"}: new batches, the atelier and quiet offers. Didn&rsquo;t sign up? Ignore this and you won&rsquo;t hear from us.</Lead>
        <Cta href={url}>Yes, sign me up</Cta>
      </EmailLayout>
    ),
    text: text("Confirm your subscription:", url),
  };
};

/** Newsletter welcome (603:6405), sent once the subscription is confirmed. */
const newsletterWelcome: Template = async ({ row, settings, baseSubject, shop }) => {
  const token = String(row.payload.token ?? "");
  if (!token) return { skip: "no token" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout
        preview="Thanks for subscribing. We write the morning a new batch is ready."
        shop={shop}
        links="newsletter"
        unsubscribeUrl={`${siteUrl()}/newsletter/unsubscribe?token=${token}`}
        reason="You get this email because you subscribed to the letter. Leave any time with Unsubscribe above."
      >
        <H1>You&rsquo;re on the list.</H1>
        <Lead>Thanks for subscribing. We write {settings.newsletter?.frequency ?? "once a month"}, on the morning a new batch is ready, so you hear before the shop does.</Lead>
        <LinkRows rows={[quizRow(settings), { ...discoveryRow, href: `${siteUrl()}/discovery` }, visitRow(settings)]} />
        <Cta href={`${siteUrl()}/our-perfumes`} link={{ href: `${siteUrl()}/newsletter/subscribed?t=${token}`, label: "Choose what you get" }}>
          Shop new batches
        </Cta>
      </EmailLayout>
    ),
    text: text("You're on the list.", `${siteUrl()}/our-perfumes`),
  };
};

/** Back in stock (606:11992) and price drop. */
async function productEmail({ row, settings, baseSubject, shop }: Ctx, kind: "back" | "drop"): Promise<Rendered> {
  const p = await getProductBySlug(String(row.payload.product_slug ?? ""));
  if (!p) return { skip: "product not found" };
  const name = p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`;
  const v = p.variants.find((x) => x.id === row.payload.variant_id) ?? p.variants.find((x) => !x.isSample);
  if (kind === "back" && v && v.stock === "sold_out") return { skip: "sold out again" };
  const url = `${siteUrl()}/p/${p.slug}`;
  const old = typeof row.payload.old_price_ngn === "number" ? row.payload.old_price_ngn : null;
  const sample = p.variants.find((x) => x.isSample && x.stock !== "sold_out");
  const size = v ? sizeLabel(v.sizeMl) : "";
  const rows: LinkRow[] = [
    ...(sample ? [{ title: `Add a ${sizeLabel(sample.sizeMl)} sample`, text: `${naira(sample.price)}, if you want to try it first`, href: url }] : []),
    p.shelf === "own"
      ? { title: "Read about the harvest", text: "Where our agarwood comes from", href: `${siteUrl()}/about#harvests` }
      : { title: `More from ${p.brandName}`, text: "Everything from the brand on our shelf", href: `${siteUrl()}/brands/${p.brandSlug}` },
    visitRow(settings),
  ];
  const lead =
    kind === "back"
      ? `You asked us to tell you. New sealed ${size ? `${size} ` : ""}bottles are on the shelf${v ? `, ${naira(v.price)}` : ""}. Bottles aren’t held for alerts, so they go to whoever checks out first.`
      : `You asked us to tell you. ${size || "It"} is now ${v ? naira(v.price) : "less"}${old ? `, down from ${naira(old)}` : ""}.`;
  return {
    subject: `${baseSubject}: ${name}`,
    element: (
      <EmailLayout
        preview={lead}
        shop={shop}
        unsubscribeUrl={`${siteUrl()}/account/alerts`}
        reason={kind === "back" ? "You get this email because you set a back-in-stock alert. That alert is now off." : "You get this email because you asked to hear when this bottle costs less."}
      >
        <H1>
          {name} {kind === "back" ? "is back." : "costs less."}
        </H1>
        <Lead>{lead}</Lead>
        <LinkRows rows={rows} />
        <Cta href={url} link={{ href: `${siteUrl()}/account/alerts`, label: "Manage alerts" }}>See {name}</Cta>
      </EmailLayout>
    ),
    text: text(`${name} ${kind === "back" ? "is back in stock" : "costs less now"}.`, url),
  };
}

const reviewRequest: Template = async ({ row, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (o.status !== "delivered") return { skip: `order is ${o.status}` };
  const items = o.lines.filter((l) => !l.parentId && !l.isFreeSample && l.productSlug);
  if (!items.length) return { skip: "nothing to review" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="How is it wearing? Two minutes, and it helps the next person choose." shop={shop} reason={ORDER_REASON}>
        <H1>How is it wearing{o.firstName ? `, ${o.firstName}` : ""}?</H1>
        <Lead>By now you know how it lasts on your skin and how far it carries. Tell us honestly; it helps the next person choose.</Lead>
        <LinkRows rows={items.map((l) => ({ title: l.name, text: "Stars, how long it lasts and a line or two", href: `${siteUrl()}/p/${l.productSlug}#reviews` }))} />
      </EmailLayout>
    ),
    text: text("How is it wearing? Leave a review:", ...items.map((l) => `${siteUrl()}/p/${l.productSlug}#reviews`)),
  };
};

const discoveryFollowUp: Template = async ({ row, settings, baseSubject, shop }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const code = String(row.payload.code ?? "");
  const { data: dc } = await supabaseAdmin.from("discount_codes").select("value, ends_at, uses").eq("code", code).maybeSingle();
  if (!dc) return { skip: "code not found" };
  if (dc.uses > 0) return { skip: "credit already used" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview={`Your ${naira(dc.value)} discovery credit is waiting.`} shop={shop} reason={ORDER_REASON}>
        <H1>Which one did you love{o.firstName ? `, ${o.firstName}` : ""}?</H1>
        <Lead>
          A week with the vials is enough to know. Your set&rsquo;s {naira(dc.value)} comes off a full bottle of the one you choose, until{" "}
          {dc.ends_at ? shortDate(dc.ends_at) : `${settings.discovery_credit?.window_days ?? 60} days after your order`}.
        </Lead>
        <CodeBox code={code} />
        <Cta href={`${siteUrl()}/our-perfumes`}>Choose your bottle</Cta>
      </EmailLayout>
    ),
    text: text(`Your discovery credit: ${code}, worth ${naira(dc.value)}.`),
  };
};

const abandonedBag: Template = async ({ row, settings, baseSubject, shop }) => {
  const names = Array.isArray(row.payload.items) ? (row.payload.items as string[]) : [];
  if (!names.length) return { skip: "bag empty" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="Your bag is where you left it." shop={shop} unsubscribeUrl={`${siteUrl()}/account/alerts`} reason="You get this email because you agreed to hear from us. Turn it off in Email settings.">
        <H1>Still thinking it over?</H1>
        <Lead>Your bag is where you left it. Stock moves quickly, and bottles aren&rsquo;t held until you check out.</Lead>
        <Heading>In your bag</Heading>
        <Lines lines={names.map((n) => ({ name: n, amount: "" }))} />
        <div style={{ height: 24 }} />
        <Cta href={`${siteUrl()}/bag`}>Back to your bag</Cta>
        <Note>Not sure yet? Every order comes with {settings.samples?.free_per_order ?? 2} free samples of our own perfumes.</Note>
      </EmailLayout>
    ),
    text: text("Your bag is where you left it:", ...names, `${siteUrl()}/bag`),
  };
};

const contactReceived: Template = async ({ row, baseSubject, shop }) => ({
  subject: baseSubject,
  element: (
    <EmailLayout preview="We have your message and will reply within a working day." shop={shop} reason="You get this email because you wrote to us through the contact form.">
      <H1>We have your message.</H1>
      <Lead>Thanks for writing. Someone from the atelier replies within a working day, usually sooner.</Lead>
      {typeof row.payload.message === "string" && <Panel title="You wrote">{row.payload.message}</Panel>}
    </EmailLayout>
  ),
  text: text("We have your message and will reply within a working day."),
});

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

const ROLE_NAME: Record<string, string> = { owner: "Owner", manager: "Manager", fulfilment: "Fulfilment" };

/** Team invite (531:4631). Sign-in is by email code, so the button opens the sign-in page. */
const teamInvite: Template = async ({ row, shop }) => {
  const role = String(row.payload.role ?? "");
  if (!ROLE_NAME[role]) return { skip: "unknown role" };
  const name = typeof row.payload.first_name === "string" && row.payload.first_name ? row.payload.first_name : null;
  const pages = and(ADMIN_NAV.flatMap((g) => g.items).filter((i) => (i.roles as string[]).includes(role)).map((i) => i.label.toLowerCase()));
  const signIn = `${siteUrl()}/account/sign-in?next=/admin`;
  return {
    subject: "You’re on the OUD & ORIGIN team",
    element: (
      <EmailLayout
        preview={`You were added to the shop's admin as ${ROLE_NAME[role]}.`}
        shop={shop}
        links="none"
        help="Questions? Reply to this email and it goes to the owner."
        reason={`You got this because the owner invited ${row.to_address} to the shop’s admin.`}
      >
        <H1>{name ? `${name}, you’re` : "You’re"} on the team</H1>
        <Lead>The owner added you to the OUD &amp; ORIGIN admin as {ROLE_NAME[role]}. Sign in with this email address: we send a 6-digit code each time, so there is no password to choose.</Lead>
        <Panel title="What you’ll see">{`${pages.charAt(0).toUpperCase()}${pages.slice(1)}. Your login is yours alone, so please don’t share the codes.`}</Panel>
        <Cta href={signIn}>Sign in to admin</Cta>
        <Note style={{ color: "#1B1B19" }}>Not expecting this? Reply and the owner will remove the access.</Note>
      </EmailLayout>
    ),
    text: text(`You were added to the OUD & ORIGIN admin as ${ROLE_NAME[role]}.`, signIn),
  };
};

function staff(heading: (row: OutboxRow) => Promise<{ title: string; lines: [string, string][]; link?: string } | null>): Template {
  return async ({ row, baseSubject, shop }) => {
    const h = await heading(row);
    if (!h) return { skip: "nothing to report" };
    return {
      subject: `${baseSubject}: ${h.title}`,
      element: (
        <EmailLayout preview={h.title} shop={shop} links="none" help={false} reason="Staff alert. Change who gets these in admin settings.">
          <H1>{h.title}</H1>
          <Info items={h.lines} />
          {h.link && <Cta href={h.link}>Open in admin</Cta>}
        </EmailLayout>
      ),
      text: text(h.title, ...h.lines.map(([k, v]) => `${k}: ${v}`), h.link),
    };
  };
}

const staffNewOrder = staff(async (row) => {
  const o = await orderFor(row);
  if (!o) return null;
  return {
    title: `${o.number}, ${naira(o.total)}`,
    lines: [
      ["Customer", `${[o.firstName, o.lastName].filter(Boolean).join(" ")} · ${o.email}${o.phone ? ` · ${o.phone}` : ""}`],
      ["Delivery", `${DELIVERY_LINE[o.deliveryMethod] ?? o.deliveryMethod}${o.deliveryWindow ? `, ${o.deliveryWindow}` : ""}`],
      ["Items", o.lines.filter((l) => !l.parentId).map((l) => `${l.qty} × ${l.name}`).join("; ")],
      ...(o.gift.wrap || o.gift.message ? ([["Gift", `${o.gift.wrap ? "Wrap" : "No wrap"}${o.gift.message ? `; card: “${o.gift.message}”` : ""}`]] as [string, string][]) : []),
    ],
    link: `${siteUrl()}/admin/orders/${o.number}`,
  };
});

const staffPaymentMismatch = staff(async (row) => {
  const p = row.payload;
  return {
    title: p.late ? `Late payment on ${p.number}` : `Payment mismatch on ${p.number}`,
    lines: [
      ["Received", `${naira(Number(p.received_ngn ?? 0))}${p.currency && p.currency !== "NGN" ? ` (${p.currency})` : ""}`],
      ["Expected", naira(Number(p.expected_ngn ?? 0))],
      ["Reference", String(p.reference ?? "")],
      ["What to do", p.late ? "The order was already cancelled or closed. Refund or re-open it." : "The order stays unpaid. Check Paystack, then refund or contact the customer."],
    ],
    link: `${siteUrl()}/admin/orders/${p.number}`,
  };
});

const staffLowStock = staff(async (row) => ({
  title: `Low stock: ${row.payload.sku}`,
  lines: [["Available", String(row.payload.available ?? "?")]],
  link: `${siteUrl()}/admin/inventory`,
}));

const staffContact = staff(async (row) => ({
  title: `Message from ${row.payload.name ?? "a customer"}`,
  lines: [
    ["From", [row.payload.name, row.payload.email, row.payload.phone].filter(Boolean).join(" · ")],
    ...(row.payload.order_number ? ([["Order", String(row.payload.order_number)]] as [string, string][]) : []),
    ["Message", String(row.payload.message ?? "")],
  ],
  link: `${siteUrl()}/admin/inbox`,
}));

const staffReturnRequested = staff(async (row) => ({
  title: `Return ${row.payload.number ?? ""} requested`,
  lines: [["Order", String(row.payload.order_number ?? "")], ["Reason", String(row.payload.reason ?? "")]],
  link: `${siteUrl()}/admin/returns`,
}));

// ---------------------------------------------------------------------------

export const TEMPLATES: Record<string, Template> = {
  awaiting_transfer: awaitingTransfer,
  payment_link: paymentLink,
  order_confirmed: orderConfirmed,
  order_packed: orderPacked,
  out_for_delivery: outForDelivery,
  order_delivered: orderDelivered,
  ready_to_collect: readyToCollect,
  order_cancelled: orderCancelled,
  refund_sent: refundSent,
  return_approved: returnTemplate("approved"),
  return_received: returnTemplate("received"),
  return_refunded: returnTemplate("refunded"),
  welcome,
  newsletter_confirm: newsletterConfirm,
  newsletter_welcome: newsletterWelcome,
  back_in_stock: (ctx) => productEmail(ctx, "back"),
  price_drop: (ctx) => productEmail(ctx, "drop"),
  review_request: reviewRequest,
  discovery_follow_up: discoveryFollowUp,
  abandoned_bag: abandonedBag,
  contact_received: contactReceived,
  team_invite: teamInvite,
  staff_new_order: staffNewOrder,
  staff_payment_mismatch: staffPaymentMismatch,
  staff_low_stock: staffLowStock,
  staff_contact_message: staffContact,
  staff_return_requested: staffReturnRequested,
};

export async function renderTemplate(row: OutboxRow): Promise<Rendered> {
  const t = TEMPLATES[row.template];
  if (!t) return { skip: `no email template for ${row.template}` };
  const [settings, { data: meta }] = await Promise.all([
    getSettings(),
    supabaseAdmin.from("message_templates").select("subject, email_enabled").eq("key", row.template).maybeSingle(),
  ]);
  if (meta && !meta.email_enabled) return { skip: "template switched off" };
  const shop: Shop = {
    url: siteUrl(),
    address: [settings.atelier?.address, settings.store?.city].filter(Boolean).join(", ") || "Lagos",
    whatsapp: contactLinks(settings).whatsapp,
  };
  return t({ row, settings, baseSubject: meta?.subject ?? "OUD & ORIGIN", shop });
}
