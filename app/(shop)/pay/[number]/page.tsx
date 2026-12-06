import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { getOrderForViewer, type OrderView } from "@/lib/data/orders";
import { getSettings, type ShopSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { confirmPayment } from "@/lib/payments/confirm";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { contactLinks } from "@/lib/contact-links";
import { ProductPhoto } from "@/components/product/product-photo";
import { orderToken } from "@/lib/order-link";
import { naira, sizeLabel } from "@/lib/format";
import { MinutesLeft, PayForm } from "./pay-form";

export const metadata: Metadata = { title: "Pay for your order", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; reference?: string; trxref?: string }> };

const LAGOS = "Africa/Lagos";
const BTN_SOLID = "flex h-13 w-full items-center justify-center bg-ink px-5 text-[13px] font-medium tracking-[0.08em] text-on-ink uppercase hover:bg-[#33332f]";
const BTN_OUTLINE = "flex h-13 w-full items-center justify-center border border-ink px-5 text-[13px] font-medium tracking-[0.08em] uppercase hover:bg-panel";
const PAID_STATES = new Set(["paid", "packed", "with_rider", "ready_to_collect", "delivered", "return_requested", "returned", "refunded"]);
const CHANNEL: Record<string, string> = { card: "by card", bank_transfer: "by bank transfer", ussd: "by USSD", in_person: "in person" };

/** Whole minutes left on the hold (server time; the page is rendered per request). */
function minutesUntil(iso: string | null) {
  return iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 60_000) : 0;
}

function list(names: string[]) {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "Your items";
}

function deliveryLine(o: OrderView, s: ShopSettings) {
  if (o.deliveryMethod === "pickup") return "Collect from the atelier";
  const m = s.delivery.methods.find((x) => x.id === o.deliveryMethod);
  const name = o.deliveryMethod === "same-day" ? "Same-day delivery" : o.deliveryMethod === "next-day" ? "Next-day delivery" : `${m?.name ?? "Delivery"}`;
  return [name, o.address?.street, o.address?.area].filter(Boolean).join(", ");
}

/** What happens next, once it's paid (Figma 441:151). */
function nextLine(o: OrderView, s: ShopSettings) {
  const m = s.delivery.methods.find((x) => x.id === o.deliveryMethod);
  const to = o.address?.street ?? "you";
  if (o.status !== "paid") return `${o.number} is on its way through the atelier. Track it below.`;
  if (o.deliveryMethod === "pickup") return `${o.number} is being packed. We’ll tell you the moment it’s ready to collect at the atelier.`;
  if (o.deliveryMethod === "same-day") {
    const cut = s.delivery.same_day_cutoff;
    const paidAt = o.paidAt ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: LAGOS }).format(new Date(o.paidAt)) : null;
    const today = !!(paidAt && cut && paidAt < cut);
    const between = m?.window ? `, between ${m.window.replace(" to ", " and ")}` : "";
    return `${o.number} is being packed for ${today ? "today’s" : "tomorrow’s"} riders. It should reach ${to} ${today ? "today" : "tomorrow"}${between}.`;
  }
  if (o.deliveryMethod === "next-day") return `${o.number} is being packed. A rider brings it to ${to} the next day${m?.window ? `, between ${m.window.replace(" to ", " and ")}` : ""}.`;
  return `${o.number} is being packed. It goes to ${to} by tracked courier, ${m?.days ?? "2 to 4 working days"}.`;
}

/** Pay by link (Figma 441:67): the order staff took on WhatsApp or by phone, ready to pay. Paying, Paid, Link ended. */
export default async function PayPage({ params, searchParams }: Props) {
  const { number } = await params;
  const sp = await searchParams;
  let order = await getOrderForViewer(number.toUpperCase(), sp.t);
  if (!order) notFound();

  // Back from Paystack: check with them directly rather than waiting for the webhook.
  const reference = sp.reference ?? sp.trxref ?? order.paymentReference;
  if (order.status === "awaiting_payment" && reference && reference === order.paymentReference) {
    await confirmPayment(reference).catch((e) => console.error("confirm on pay link", e));
    order = (await getOrderForViewer(order.number, sp.t))!;
  }

  // Whoever got this far may pay (the link, the owner, or staff), so the page signs its own links.
  const token = orderToken(order.number);
  const [settings, catalogue] = await Promise.all([getSettings(), getCatalogue()]);
  const bySlug = new Map(catalogue.map((p) => [p.slug, p]));
  const top = order.lines.filter((l) => !l.parentId);
  const items = top.filter((l) => !l.isFreeSample);
  const samples = top.filter((l) => l.isFreeSample);
  const name = [order.firstName, order.lastName].filter(Boolean).join(" ");
  const holdMinutes = settings.payments.bank_transfer_hold_minutes;
  const minutesLeft = minutesUntil(order.expiresAt);
  const open = order.status === "awaiting_payment" && minutesLeft > 0;

  if (PAID_STATES.has(order.status)) {
    const { data: pay } = await supabaseAdmin.from("payments").select("channel").eq("order_id", order.id).eq("status", "success").order("created_at", { ascending: false }).limit(1).maybeSingle();
    const how = CHANNEL[pay?.channel ?? order.paymentMethod ?? ""] ?? "";
    return (
      <main className="mx-auto flex w-full max-w-140 flex-col px-4 pt-5 pb-8 lg:pt-14">
        <CircleCheck className="size-7" strokeWidth={1.25} aria-hidden />
        <h1 className="mt-3.5 text-[28px] leading-tight font-light lg:text-[36px]">Paid, thank you</h1>
        <p className="mt-2 text-[15px] leading-[1.35] text-soft">{nextLine(order, settings)}</p>
        <dl className="mt-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-4 border-b border-line py-3">
            <dt className="text-[13px] text-soft">Paid</dt>
            <dd className="text-[14px] tabular-nums">{naira(order.total)}{how ? ` ${how}` : ""}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-line py-3">
            <dt className="text-[13px] text-soft">Receipt</dt>
            <dd className="text-right text-[14px]">{/@example\.(com|org|net)$/i.test(order.email) ? "In your order page" : `Sent to ${order.email}`}</dd>
          </div>
        </dl>
        <div className="h-28 lg:hidden" aria-hidden />
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-canvas px-4 pt-3 pb-5 lg:static lg:mt-8 lg:border-t-0 lg:p-0">
          <Link href={`/track?number=${order.number}&t=${token}`} className={BTN_OUTLINE}>Track this order</Link>
        </div>
      </main>
    );
  }

  if (!open) {
    const whatsapp = contactLinks(settings).whatsapp;
    const wasPaid = !!order.paidAt;
    return (
      <main className="mx-auto flex w-full max-w-140 flex-col px-4 pt-5 pb-8 lg:pt-14">
        <h1 className="text-[28px] leading-tight font-light lg:text-[36px]">{wasPaid ? "This order was cancelled" : "This link has ended"}</h1>
        <p className="mt-2 text-[15px] leading-[1.35] text-soft">
          {wasPaid
            ? `${order.cancelReason ?? "It was cancelled"}. Any refund goes back the way you paid.`
            : `It was kept for ${holdMinutes} minutes, so ${list(items.map((l) => l.name))} went back on sale. Nothing was charged.`}
        </p>
        <p className="mt-4 text-[15px] leading-[1.35] text-ink">Message us and we’ll send a new link if {items.length > 1 ? "they’re" : "it’s"} still in stock.</p>
        <div className="h-40 lg:hidden" aria-hidden />
        <div className="fixed inset-x-0 bottom-0 flex flex-col gap-2.5 border-t border-line bg-canvas px-4 pt-3 pb-5 lg:static lg:mt-8 lg:border-t-0 lg:p-0">
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noreferrer" className={BTN_SOLID}>Message us on WhatsApp</a>
          ) : (
            <Link href={`/contact?order=${order.number}`} className={BTN_SOLID}>Message us</Link>
          )}
          <Link href="/shop" className={BTN_OUTLINE}>Shop the perfumes</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-140 flex-col px-4 pt-5 pb-8 lg:pt-14">
      <h1 className="text-[26px] leading-tight font-light lg:text-[36px]">Pay for your order</h1>
      <p className="mt-1.5 text-[14px] leading-[1.3] text-soft">
        {order.number}{name ? ` for ${name}` : ""}. Kept for you for <MinutesLeft until={order.expiresAt!} initial={minutesLeft} />.
      </p>
      <ul className="mt-4 flex flex-col">
        {items.map((l) => {
          const p = l.productSlug ? bySlug.get(l.productSlug) : undefined;
          const img = p?.image?.url;
          return (
            <li key={l.id} className="flex items-center gap-3 border-b border-line py-2.5">
              <span className="relative size-12 shrink-0 bg-panel">
                {img && <ProductPhoto src={img} alt="" fill sizes="48px" className={img.startsWith("http") ? "object-contain p-1" : "object-cover"} />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[14px]">{l.qty > 1 ? `${l.qty} × ` : ""}{l.name}</span>
                {l.sizeMl ? <span className="text-[12px] text-soft">{sizeLabel(l.sizeMl)}</span> : null}
              </span>
              <span className="shrink-0 text-[14px] tabular-nums">{naira(l.lineTotal)}</span>
            </li>
          );
        })}
        {samples.map((l) => (
          <li key={l.id} className="flex items-start gap-3 border-b border-line py-2.5 text-[13px]">
            <span className="flex-1 text-soft">Free {sizeLabel(l.sizeMl, true)} sample{l.name ? ` of ${l.name.replace(" (free sample)", "")}` : ""}</span>
            <span className="shrink-0">Free</span>
          </li>
        ))}
        {order.giftWrap > 0 && (
          <li className="flex items-start gap-3 border-b border-line py-2.5 text-[13px]">
            <span className="flex-1 text-soft">Gift wrap and a note</span>
            <span className="shrink-0 tabular-nums">{naira(order.giftWrap)}</span>
          </li>
        )}
        {order.discount > 0 && (
          <li className="flex items-start gap-3 border-b border-line py-2.5 text-[13px]">
            <span className="flex-1 text-soft">Saving{order.discountCode ? ` (${order.discountCode})` : ""}</span>
            <span className="shrink-0 tabular-nums">−{naira(order.discount)}</span>
          </li>
        )}
        <li className="flex items-start gap-3 border-b border-line py-2.5 text-[13px]">
          <span className="flex-1 text-soft">{deliveryLine(order, settings)}</span>
          <span className="shrink-0 tabular-nums">{order.deliveryFee ? naira(order.deliveryFee) : "Free"}</span>
        </li>
      </ul>
      <PayForm number={order.number} token={token} total={order.total} />
    </main>
  );
}
