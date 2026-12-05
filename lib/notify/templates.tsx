import "server-only";

import * as React from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getOrderForSystem, type OrderView } from "@/lib/data/orders";
import { getSettings, type ShopSettings } from "@/lib/data/settings";
import { getProductBySlug } from "@/lib/data/catalogue";
import { orderToken, siteUrl } from "@/lib/order-link";
import { dateTime, naira, shortDate, sizeLabel } from "@/lib/format";
import { Img } from "@react-email/components";
import { Cta, EmailLayout, Eyebrow, H1, KeyValues, Lines, P, Panel, Small, Totals, type EmailLine } from "@/emails/components";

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
type Ctx = { row: OutboxRow; settings: ShopSettings; baseSubject: string };
type Template = (ctx: Ctx) => Promise<Rendered>;

const PAYMENT: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD" };
const DELIVERY: Record<string, string> = {
  "same-day": "Same-day, Lagos",
  "next-day": "Next-day, Lagos",
  pickup: "Collect from the atelier",
  nationwide: "Nationwide",
  worldwide: "Worldwide",
};
const REFUND_TO: Record<string, string> = { card: "your card", original_method: "the way you paid", bank_transfer: "your bank account", store_credit: "store credit" };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function orderFor(row: OutboxRow) {
  const number = String(row.payload.number ?? row.payload.order_number ?? "");
  return number ? getOrderForSystem(number) : null;
}

/** Where the shopper can see the order: their account, or the signed guest link. */
function orderUrl(o: OrderView & { userId: string | null }) {
  return o.userId ? `${siteUrl()}/account/orders/${o.number}` : `${siteUrl()}/order/${o.number}/thanks?t=${orderToken(o.number)}`;
}

function linesOf(o: OrderView, hidePrices = false): EmailLine[] {
  const parents = o.lines.filter((l) => !l.parentId);
  return parents.map((l) => {
    const kids = o.lines.filter((c) => c.parentId === l.id).map((c) => c.name);
    return {
      name: l.name,
      detail: kids.length ? kids.join(" + ") : l.sizeMl ? sizeLabel(l.sizeMl, l.isFreeSample) : null,
      qty: l.qty,
      amount: hidePrices ? "" : l.isFreeSample ? "Free" : naira(l.lineTotal),
    };
  });
}

function totalsOf(o: OrderView) {
  const rows: [string, string][] = [["Subtotal", naira(o.subtotal)]];
  if (o.discount > 0) rows.push([`Discount${o.discountCode ? ` (${o.discountCode})` : ""}`, `-${naira(o.discount)}`]);
  rows.push(["Delivery", o.deliveryFee === 0 ? "Free" : naira(o.deliveryFee)]);
  if (o.giftWrap > 0) rows.push(["Gift wrap", naira(o.giftWrap)]);
  return <Totals rows={rows} total={["Total", naira(o.total)]} note={`Includes ${naira(o.vatIncluded)} VAT`} />;
}

function addressLine(o: OrderView, settings: ShopSettings) {
  if (o.deliveryMethod === "pickup") return settings.atelier?.address ?? "Our atelier";
  const a = o.address ?? {};
  return [[o.firstName, o.lastName].filter(Boolean).join(" "), a.street, a.area, a.state ?? a.country].filter(Boolean).join(", ");
}

function hello(o: OrderView) {
  return o.firstName ? `${o.firstName}, ` : "";
}

/** Plain-text twin for clients that show text only (and spam filters). */
function text(...parts: (string | null | undefined | false)[]) {
  return parts.filter(Boolean).join("\n\n") + "\n\nOud & Origin, Lagos";
}

function subjectFor(base: string, o?: { number: string } | null) {
  return o ? `${base} · ${o.number}` : base;
}

// ---------------------------------------------------------------------------
// Customer: order journey
// ---------------------------------------------------------------------------

const awaitingTransfer: Template = async ({ row, baseSubject }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (o.status !== "awaiting_payment") return { skip: `order is ${o.status}` };
  const acct = o.transferAccount;
  const url = `${siteUrl()}/checkout/transfer?order=${o.number}&t=${orderToken(o.number)}`;
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`Transfer ${naira(o.total)} to finish order ${o.number}.`}>
        <Eyebrow>Order {o.number}</Eyebrow>
        <H1>Waiting for your transfer</H1>
        <P soft>{hello(o)}send exactly {naira(o.total)} to the account below from any Nigerian bank app. We hold your items until {o.expiresAt ? dateTime(o.expiresAt) : "the time shown on the page"}.</P>
        {acct && (
          <Panel>
            <KeyValues items={[["Account number", <strong key="n" style={{ fontSize: 20, letterSpacing: "0.04em" }}>{acct.accountNumber}</strong>], ["Bank", acct.bank], ["Account name", acct.accountName], ["Amount", naira(o.total)]]} />
          </Panel>
        )}
        <Cta href={url}>See transfer details</Cta>
        <Small>The account is for this order only. If the time runs out, the order is cancelled and nothing is taken.</Small>
      </EmailLayout>
    ),
    text: text(`Order ${o.number}: transfer ${naira(o.total)}`, acct && `${acct.bank} · ${acct.accountName} · ${acct.accountNumber}`, url),
  };
};

const orderConfirmed: Template = async ({ row, settings, baseSubject }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const hide = !!o.gift.hide_prices;
  const samples = o.lines.filter((l) => l.isFreeSample).length;
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`We have your order ${o.number} and ${naira(o.total)} payment.`} footerNote={`You're getting this because you ordered from us as ${o.email}.`}>
        <Eyebrow>Order {o.number}</Eyebrow>
        <H1>{o.firstName ? `Thank you, ${o.firstName}` : "Thank you"}</H1>
        <P soft>We&rsquo;ve got your order and your {naira(o.total)} payment. Next we pack it and check every seal{o.deliveryMethod === "pickup" ? ", then tell you when it’s ready to collect." : ", then a rider brings it to you."}</P>
        <KeyValues
          items={[
            [o.deliveryMethod === "pickup" ? "Collect from" : "Delivering to", addressLine(o, settings)],
            ["Delivery", `${DELIVERY[o.deliveryMethod] ?? o.deliveryMethod}${o.deliveryWindow ? `, ${o.deliveryWindow}` : ""}`],
            ["Payment", `${PAYMENT[o.paymentMethod ?? ""] ?? "Paid"}${o.paidAt ? `, ${shortDate(o.paidAt)}` : ""}`],
          ]}
        />
        <Lines lines={linesOf(o, hide)} />
        {!hide && totalsOf(o)}
        {samples > 0 && <Small>{samples} free {samples === 1 ? "sample is" : "samples are"} in the box, 2 ml of our own perfumes.</Small>}
        {(o.gift.wrap || o.gift.message) && (
          <Panel>
            <P style={{ margin: 0 }}>{o.gift.wrap ? "Gift wrapped" : "Gift"}{o.gift.hide_prices ? ", prices hidden on the note" : ""}.</P>
            {o.gift.message && <P soft style={{ margin: "8px 0 0", fontStyle: "italic" }}>&ldquo;{o.gift.message}&rdquo;</P>}
          </Panel>
        )}
        <Cta href={orderUrl(o)}>View your order</Cta>
      </EmailLayout>
    ),
    text: text(`Order ${o.number} confirmed: ${naira(o.total)}`, addressLine(o, settings), orderUrl(o)),
  };
};

/** Short status updates share one shape. */
function statusUpdate(opts: {
  eyebrow?: string;
  heading: (o: OrderView) => string;
  body: (o: OrderView, s: ShopSettings) => React.ReactNode;
  textBody: (o: OrderView, s: ShopSettings) => string;
  tone?: "panel" | "sage";
  when?: (o: OrderView) => string | null; // returns a skip reason
  cta?: string;
}): Template {
  return async ({ row, settings, baseSubject }) => {
    const o = await orderFor(row);
    if (!o) return { skip: "order not found" };
    const why = opts.when?.(o);
    if (why) return { skip: why };
    return {
      subject: subjectFor(baseSubject, o),
      element: (
        <EmailLayout preview={opts.textBody(o, settings)}>
          <Eyebrow>{opts.eyebrow ?? `Order ${o.number}`}</Eyebrow>
          <H1>{opts.heading(o)}</H1>
          {opts.body(o, settings)}
          <Lines lines={linesOf(o, true).map((l) => ({ ...l, amount: "" }))} />
          <Cta href={orderUrl(o)} secondary>{opts.cta ?? "View your order"}</Cta>
        </EmailLayout>
      ),
      text: text(opts.textBody(o, settings), orderUrl(o)),
    };
  };
}

const orderPacked = statusUpdate({
  heading: () => "Packed and checked",
  body: (o) => <P soft>{hello(o)}your order is packed and every seal checked. We&rsquo;ll send the rider&rsquo;s name and number when they set off{o.deliveryWindow ? `, ${o.deliveryWindow}` : ""}.</P>,
  textBody: (o) => `Order ${o.number} is packed. We'll send the rider's details when they set off.`,
});

const outForDelivery = statusUpdate({
  heading: () => "On its way",
  body: (o, s) => (
    <>
      <P soft>{hello(o)}your order has left us.{o.deliveryWindow ? ` Expect it ${o.deliveryWindow}.` : ""}</P>
      {o.delivery?.riderFirstName && (
        <Panel tone="sage">
          <P style={{ margin: 0 }}>
            {o.delivery.riderFirstName} is bringing it{o.delivery.riderPhone ? <>: <a href={`tel:${o.delivery.riderPhone}`} style={{ color: "#1B1B19" }}>{o.delivery.riderPhone}</a></> : "."}
          </P>
          {o.delivery.trackingUrl && <Small><a href={o.delivery.trackingUrl} style={{ color: "#5B534D" }}>Track the delivery</a></Small>}
        </Panel>
      )}
      <Small>Delivering to {addressLine(o, s)}.</Small>
    </>
  ),
  textBody: (o) => `Order ${o.number} is on its way${o.delivery?.riderFirstName ? ` with ${o.delivery.riderFirstName}${o.delivery.riderPhone ? ` (${o.delivery.riderPhone})` : ""}` : ""}.`,
});

const orderDelivered = statusUpdate({
  heading: () => "Delivered",
  body: (o, s) => (
    <P soft>
      {hello(o)}your order has arrived. Enjoy it. If anything isn&rsquo;t right, tell us within {s.returns?.damage_report_hours ?? 48} hours; sealed bottles can come back within {s.returns?.window_days ?? 14} days.
    </P>
  ),
  textBody: (o) => `Order ${o.number} has been delivered.`,
});

const readyToCollect = statusUpdate({
  heading: () => "Ready to collect",
  body: (o, s) => {
    const h = s.atelier?.hours;
    return (
      <>
        <P soft>{hello(o)}your order is packed and waiting at the atelier. Bring this email or your order number.</P>
        <Panel>
          <KeyValues items={[["Address", s.atelier?.address ?? "Our atelier"], ...(h ? ([["Opening hours", `Mon to Fri ${h.mon_fri} · Sat ${h.sat} · Sun ${h.sun}`]] as [string, string][]) : [])]} />
        </Panel>
      </>
    );
  },
  textBody: (o, s) => `Order ${o.number} is ready to collect at ${s.atelier?.address ?? "the atelier"}.`,
});

const orderCancelled: Template = async ({ row, baseSubject }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (o.cancelReason === "Replaced by a new checkout") return { skip: "superseded by a new checkout" };
  const wasPaid = row.payload.was_paid === true || !!o.paidAt;
  const unpaidExpiry = !wasPaid;
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={wasPaid ? `Order ${o.number} is cancelled. ${naira(o.total)} is coming back to you.` : `Order ${o.number} is cancelled. No payment was taken.`}>
        <Eyebrow>Order {o.number}</Eyebrow>
        <H1>Order cancelled</H1>
        <P soft>
          {unpaidExpiry
            ? `${hello(o)}we didn’t receive payment in time, so we’ve released the items. Nothing was taken from you.`
            : `${hello(o)}your order is cancelled${o.cancelReason ? `: ${o.cancelReason}` : ""}.`}
        </P>
        {wasPaid && (
          <Panel>
            <P style={{ margin: 0 }}>{naira(o.total)} is coming back to the way you paid, usually within 5 working days. We&rsquo;ll email when it&rsquo;s sent.</P>
          </Panel>
        )}
        <Lines lines={linesOf(o, true).map((l) => ({ ...l, amount: "" }))} />
        {unpaidExpiry && <Cta href={`${siteUrl()}/bag`}>Order again</Cta>}
      </EmailLayout>
    ),
    text: text(`Order ${o.number} is cancelled.`, wasPaid ? `${naira(o.total)} is coming back to you within 5 working days.` : "No payment was taken."),
  };
};

const refundSent: Template = async ({ row, baseSubject }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const { data: refunds } = await supabaseAdmin.from("refunds").select("amount_ngn, destination, working_days, store_credit_code").eq("order_id", o.id).order("created_at", { ascending: false }).limit(1);
  const r = refunds?.[0];
  const amount = r?.amount_ngn ?? o.total;
  return {
    subject: subjectFor(baseSubject, o),
    element: (
      <EmailLayout preview={`${naira(amount)} is on its way back to you.`}>
        <Eyebrow>Order {o.number}</Eyebrow>
        <H1>Your refund is on its way</H1>
        <P soft>
          {hello(o)}we&rsquo;ve sent {naira(amount)} to {REFUND_TO[r?.destination ?? "original_method"] ?? "you"}.
          {r?.destination === "store_credit" && r.store_credit_code ? ` Use code ${r.store_credit_code} at checkout.` : ` Banks usually show it within ${r?.working_days ?? 5} working days.`}
        </P>
        <Cta href={orderUrl(o)} secondary>View your order</Cta>
      </EmailLayout>
    ),
    text: text(`Refund of ${naira(amount)} for ${o.number} is on its way.`),
  };
};

// ---------------------------------------------------------------------------
// Customer: returns
// ---------------------------------------------------------------------------

function returnTemplate(kind: "approved" | "received" | "refunded"): Template {
  return async ({ row, settings, baseSubject }) => {
    const { data: rt } = await supabaseAdmin
      .from("returns")
      .select("number, method, drop_off_by, pickup_at, refund_ngn, refund_to, orders ( number, first_name, user_id )")
      .eq("id", String(row.payload.return_id ?? ""))
      .maybeSingle();
    if (!rt) return { skip: "return not found" };
    const first = rt.orders?.first_name ? `${rt.orders.first_name}, ` : "";
    const url = rt.orders?.user_id ? `${siteUrl()}/account/orders/${rt.orders.number}` : `${siteUrl()}/track`;
    const heading = kind === "approved" ? "Your return is approved" : kind === "received" ? "We have your return" : "Your return is refunded";
    const body =
      kind === "approved"
        ? rt.method === "atelier"
          ? `${first}bring the sealed bottle to the atelier${rt.drop_off_by ? ` by ${shortDate(rt.drop_off_by)}` : ""}, with the return number ${rt.number}.`
          : `${first}a rider will collect it${rt.pickup_at ? ` on ${dateTime(rt.pickup_at)}` : " soon; we’ll confirm the time"}. Keep it sealed and in its box.`
        : kind === "received"
          ? `${first}your return ${rt.number} has arrived and we’re checking it. We’ll refund ${rt.refund_ngn ? naira(rt.refund_ngn) : "you"} once it passes.`
          : `${first}we’ve refunded ${rt.refund_ngn ? naira(rt.refund_ngn) : "your return"} to ${REFUND_TO[rt.refund_to] ?? "you"}. Banks usually show it within 5 working days.`;
    return {
      subject: `${baseSubject} · ${rt.number}`,
      element: (
        <EmailLayout preview={body}>
          <Eyebrow>Return {rt.number} · order {rt.orders?.number}</Eyebrow>
          <H1>{heading}</H1>
          <P soft>{body}</P>
          {kind === "approved" && rt.method === "atelier" && (
            <Panel>
              <KeyValues items={[["Atelier", settings.atelier?.address ?? "Our atelier"], ["Hours", settings.atelier?.hours ? `Mon to Fri ${settings.atelier.hours.mon_fri} · Sat ${settings.atelier.hours.sat}` : "See our contact page"]]} />
            </Panel>
          )}
          <Cta href={url} secondary>See your order</Cta>
        </EmailLayout>
      ),
      text: text(heading, body),
    };
  };
}

// ---------------------------------------------------------------------------
// Customer: account, alerts, follow-ups
// ---------------------------------------------------------------------------

const welcome: Template = async ({ row, baseSubject }) => {
  const name = typeof row.payload.first_name === "string" ? row.payload.first_name : null;
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="Your account is open: orders, addresses and your wishlist in one place.">
        <Eyebrow>Welcome</Eyebrow>
        <H1>{name ? `Welcome, ${name}` : "Welcome to Oud & Origin"}</H1>
        <P soft>Your account is open. Follow orders from packing to your door, keep addresses for one-tap checkout, and save bottles to hear when they&rsquo;re back.</P>
        <P soft>Sign in any time with a code to this email. No password to remember.</P>
        <Cta href={`${siteUrl()}/our-perfumes`}>See our perfumes</Cta>
      </EmailLayout>
    ),
    text: text("Your Oud & Origin account is open.", `${siteUrl()}/account`),
  };
};

const newsletterConfirm: Template = async ({ row, baseSubject }) => {
  const token = String(row.payload.token ?? "");
  if (!token) return { skip: "no token" };
  const url = `${siteUrl()}/newsletter/confirm?token=${token}`;
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="One tap to confirm: new harvests, restocks and quiet sales, once a month.">
        <Eyebrow>Letters from the house</Eyebrow>
        <H1>Confirm your subscription</H1>
        <P soft>Tap below and we&rsquo;ll write about once a month: new harvests, restocks and quiet sales. Didn&rsquo;t sign up? Ignore this and you won&rsquo;t hear from us.</P>
        <Cta href={url}>Yes, sign me up</Cta>
      </EmailLayout>
    ),
    text: text("Confirm your subscription:", url),
  };
};

async function productEmail(row: OutboxRow, baseSubject: string, kind: "back" | "drop"): Promise<Rendered> {
  const p = await getProductBySlug(String(row.payload.product_slug ?? ""));
  if (!p) return { skip: "product not found" };
  const brand = p.shelf === "own" ? "Oud & Origin" : p.brandName;
  const v = p.variants.find((x) => x.id === row.payload.variant_id) ?? p.variants.find((x) => !x.isSample);
  if (kind === "back" && v && v.stock === "sold_out") return { skip: "sold out again" };
  const url = `${siteUrl()}/p/${p.slug}`;
  const old = typeof row.payload.old_price_ngn === "number" ? row.payload.old_price_ngn : null;
  return {
    subject: `${baseSubject}: ${brand} ${p.displayName}`,
    element: (
      <EmailLayout
        preview={kind === "back" ? `${brand} ${p.displayName} is back. Stock is limited.` : `${brand} ${p.displayName} now costs less.`}
        footerNote="You asked us to tell you about this bottle."
        unsubscribeUrl={`${siteUrl()}/account/alerts`}
      >
        <Eyebrow>{kind === "back" ? "Back in stock" : "Price drop"}</Eyebrow>
        <H1>{brand} {p.displayName}</H1>
        {p.image && <Img src={p.image.url} alt={`${brand} ${p.displayName}`} width={240} style={{ display: "block", margin: "0 0 20px", background: "#F9F6F0" }} />}
        <P soft>
          {kind === "back" ? "It’s back on the shelf" : "It costs less now"}
          {v ? `: ${sizeLabel(v.sizeMl)} for ${naira(v.price)}` : ""}
          {old && v ? `, down from ${naira(old)}` : ""}. {kind === "back" ? "We don’t hold stock for alerts, so it goes to whoever checks out first." : ""}
        </P>
        <Cta href={url}>See it</Cta>
      </EmailLayout>
    ),
    text: text(`${brand} ${p.displayName} ${kind === "back" ? "is back in stock" : "costs less now"}.`, url),
  };
}

const reviewRequest: Template = async ({ row, baseSubject }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  if (!["delivered"].includes(o.status)) return { skip: `order is ${o.status}` };
  const items = o.lines.filter((l) => !l.parentId && !l.isFreeSample && l.productSlug);
  if (!items.length) return { skip: "nothing to review" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="Ten days in: how is it wearing? Two minutes, and it helps the next person choose.">
        <Eyebrow>Order {o.number}</Eyebrow>
        <H1>How is it wearing?</H1>
        <P soft>{hello(o)}ten days in, you know how it lasts on your skin and how far it carries. Tell us honestly; it helps the next person choose.</P>
        {items.map((l) => (
          <Cta key={l.id} href={`${siteUrl()}/p/${l.productSlug}#reviews`} secondary>Review {l.name}</Cta>
        ))}
      </EmailLayout>
    ),
    text: text("How is it wearing? Leave a review:", ...items.map((l) => `${siteUrl()}/p/${l.productSlug}#reviews`)),
  };
};

const discoveryFollowUp: Template = async ({ row, settings, baseSubject }) => {
  const o = await orderFor(row);
  if (!o) return { skip: "order not found" };
  const code = String(row.payload.code ?? "");
  const { data: dc } = await supabaseAdmin.from("discount_codes").select("value, ends_at, uses").eq("code", code).maybeSingle();
  if (!dc) return { skip: "code not found" };
  if (dc.uses > 0) return { skip: "credit already used" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview={`Your ${naira(dc.value)} discovery credit is waiting.`}>
        <Eyebrow>Your discovery set</Eyebrow>
        <H1>Which one did you love?</H1>
        <P soft>{hello(o)}a week with the vials is enough to know. Your set&rsquo;s price comes off a full bottle of the one you choose.</P>
        <Panel>
          <KeyValues items={[["Your code", <strong key="c" style={{ letterSpacing: "0.08em" }}>{code}</strong>], ["Worth", naira(dc.value)], ["Use by", dc.ends_at ? shortDate(dc.ends_at) : `${settings.discovery_credit?.window_days ?? 60} days`]]} />
        </Panel>
        <Cta href={`${siteUrl()}/our-perfumes`}>Choose your bottle</Cta>
      </EmailLayout>
    ),
    text: text(`Your discovery credit: ${code}, worth ${naira(dc.value)}.`),
  };
};

const abandonedBag: Template = async ({ row, baseSubject }) => {
  const names = Array.isArray(row.payload.items) ? (row.payload.items as string[]) : [];
  if (!names.length) return { skip: "bag empty" };
  return {
    subject: baseSubject,
    element: (
      <EmailLayout preview="Your bag is where you left it." footerNote="You agreed to hear from us at checkout." unsubscribeUrl={`${siteUrl()}/account/details`}>
        <Eyebrow>Your bag</Eyebrow>
        <H1>Still thinking it over?</H1>
        <P soft>Your bag is where you left it. Stock moves quickly, and we can&rsquo;t hold bottles until you check out.</P>
        <Lines lines={names.map((n) => ({ name: n, qty: 1, amount: "" }))} />
        <Cta href={`${siteUrl()}/bag`}>Back to your bag</Cta>
        <Small>Not sure which to choose? Every order comes with two free samples of our own perfumes.</Small>
      </EmailLayout>
    ),
    text: text("Your bag is where you left it:", ...names, `${siteUrl()}/bag`),
  };
};

const contactReceived: Template = async ({ row, baseSubject }) => ({
  subject: baseSubject,
  element: (
    <EmailLayout preview="We have your message and will reply within a working day.">
      <Eyebrow>Contact</Eyebrow>
      <H1>We have your message</H1>
      <P soft>Thanks for writing. Someone from the atelier will reply within a working day, usually sooner.</P>
      {typeof row.payload.message === "string" && (
        <Panel><P soft style={{ margin: 0, whiteSpace: "pre-line" }}>{row.payload.message}</P></Panel>
      )}
    </EmailLayout>
  ),
  text: text("We have your message and will reply within a working day."),
});

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

function staff(heading: (row: OutboxRow) => Promise<{ title: string; lines: [string, string][]; link?: string } | null>): Template {
  return async ({ row, baseSubject }) => {
    const h = await heading(row);
    if (!h) return { skip: "nothing to report" };
    return {
      subject: `${baseSubject}: ${h.title}`,
      element: (
        <EmailLayout preview={h.title} footerNote="Staff alert. Change who gets these in admin settings.">
          <Eyebrow>Staff</Eyebrow>
          <H1>{h.title}</H1>
          <KeyValues items={h.lines} />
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
      ["Delivery", `${DELIVERY[o.deliveryMethod] ?? o.deliveryMethod}${o.deliveryWindow ? `, ${o.deliveryWindow}` : ""}`],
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
  back_in_stock: ({ row, baseSubject }) => productEmail(row, baseSubject, "back"),
  price_drop: ({ row, baseSubject }) => productEmail(row, baseSubject, "drop"),
  review_request: reviewRequest,
  discovery_follow_up: discoveryFollowUp,
  abandoned_bag: abandonedBag,
  contact_received: contactReceived,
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
  return t({ row, settings, baseSubject: meta?.subject ?? "Oud & Origin" });
}
