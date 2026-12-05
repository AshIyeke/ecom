import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser, getRefunds } from "@/lib/data/account";
import { getCatalogue } from "@/lib/data/catalogue";
import { getOrderForViewer } from "@/lib/data/orders";
import { getSettings } from "@/lib/data/settings";
import { Logo } from "@/components/layout/logo";
import { ItemName, deliveryLabelFor, orderBreakdown } from "@/components/order/order-summary-panel";
import { contactLinks } from "@/lib/contact-links";
import { naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PrintButton } from "./print-button";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Receipt ${number.toUpperCase()}`, robots: { index: false } };
}

const PAYMENT: Record<string, string> = { card: "by card", bank_transfer: "by bank transfer", ussd: "by USSD" };
const SMALL = "text-[11px] font-medium tracking-[0.05em] uppercase text-soft";
const REFUND_TO: Record<string, string> = { card: "on your card", original_method: "where you paid from", bank_transfer: "in your bank account", store_credit: "as store credit" };

/** "1 Dec 2026, 12:40 pm" in Lagos time. */
function stamp(v: string) {
  const d = new Date(v);
  const t = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }).format(d).replace(/\s?([ap])m$/i, " $1m");
  return `${shortDate(d)}, ${t}`;
}

/** Receipt (Figma 605:5519 / 605:5805, refunded 605:6027 / 605:6322): a paper sheet on the panel, printable. */
export default async function ReceiptPage({ params }: Props) {
  const { number } = await params;
  await getAccountUser(`/account/orders/${number}/receipt`);
  const [order, settings, catalogue] = await Promise.all([getOrderForViewer(number), getSettings(), getCatalogue()]);
  if (!order || !order.paidAt) notFound();
  const refunds = (await getRefunds(order.id)).filter((r) => r.status === "processed");
  const refunded = refunds.reduce((n, r) => n + r.amount, 0);
  const last = refunds.at(-1);
  const { rows, samples, listSubtotal, saving, savingLabel } = orderBreakdown(order, catalogue);
  const sampleMl = order.lines.find((l) => l.isFreeSample)?.sizeMl;
  const links = contactLinks(settings);
  const shopEmail = links.email?.replace(/^mailto:/, "");
  const cancelled = order.status === "cancelled";
  const area = [order.address?.area, order.address?.state].filter(Boolean).join(", ");
  const name = [order.firstName, order.lastName].filter(Boolean).join(" ");
  const method = deliveryLabelFor(order.deliveryMethod);
  const short = method.replace(/ delivery/, "").replace(/^Atelier pickup$/, "Pickup at the atelier");

  const facts: [string, string][] = [
    ["Order", order.number],
    ["Placed", stamp(order.placedAt)],
    ["Paid", `${stamp(order.paidAt)}${order.paymentMethod && PAYMENT[order.paymentMethod] ? `, ${PAYMENT[order.paymentMethod]}` : ""}`],
    cancelled ? ["Status", "Cancelled before packing"] : ["Delivery", short],
  ];
  const vatPct = ((settings.vat?.rate ?? 0.075) * 100).toFixed(1).replace(/\.0$/, "");
  const notes = [
    `Prices include VAT at ${vatPct}% (${naira(order.vatIncluded)} in this order).`,
    cancelled ? "Nothing was sent, so there is nothing to return." : `Sealed bottles can be returned within ${settings.returns.window_days} days of delivery.`,
    "Thank you for shopping with us.",
  ];

  return (
    <div className="bg-panel px-4 pt-6 pb-12 lg:px-12 lg:pt-14 lg:pb-14 print:bg-white print:p-0">
      <div className="mx-auto flex max-w-190 flex-col gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <Link href={`/account/orders/${order.number}`} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">← Back to order</Link>
          <PrintButton className="max-sm:w-full" />
        </div>

        <article className="flex flex-col gap-8 border border-line bg-canvas px-5 py-8 lg:px-14 lg:py-14 print:border-0 print:p-0">
          <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <Logo size={[22, 25]} />
            <div className="sm:text-right">
              <h1 className="text-[28px] leading-none font-light uppercase lg:text-[32px]">Receipt</h1>
              <p className="mt-2 text-[12px] text-soft">RC-{order.number.replace(/^OO-/, "")}</p>
            </div>
          </header>

          {refunded > 0 && (
            <p className="bg-peach px-4 py-3 text-[13px] leading-[1.5]">
              Refunded {refunded >= order.total ? "in full" : naira(refunded)}
              {last?.processedAt ? ` on ${stamp(last.processedAt)}` : ""}.
              {last ? ` The money is back ${REFUND_TO[last.destination] ?? "with you"}${last.destination === "store_credit" ? "" : ` within ${last.workingDays ?? settings.returns.refund_working_days} working days`}.` : ""}
            </p>
          )}

          <dl className="flex flex-col text-[13px]">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-1.5">
                <dt className="text-soft">{k}</dt>
                <dd className="text-right tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-6 text-[13px] leading-[1.6] sm:grid-cols-2 sm:gap-10">
            <div>
              <p className={SMALL}>From</p>
              <p className="mt-2 font-medium uppercase">{settings.store.name}</p>
              <p className="text-soft">{settings.atelier?.address}, {settings.store.city}</p>
              {shopEmail && <p className="text-soft">{shopEmail}</p>}
            </div>
            <div>
              <p className={SMALL}>Billed to</p>
              <p className="mt-2 font-medium">{name || order.email}</p>
              {order.address?.street && <p className="text-soft">{[order.address.street, area].filter(Boolean).join(", ")}</p>}
              <p className="break-all text-soft">{order.email}</p>
            </div>
          </div>

          <table className="w-full text-[13px]">
            <caption className="sr-only">Items</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={cn(SMALL, "pb-2.5 text-left")}>Item</th>
                <th scope="col" className={cn(SMALL, "pb-2.5 text-right")}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-b border-line align-top">
                  <td className="py-3.5 pr-4">
                    <span className="block tracking-[0.02em] uppercase"><ItemName row={r} /></span>
                    <span className="mt-1 block text-[12px] text-soft">{r.detail}</span>
                  </td>
                  <td className="py-3.5 text-right font-semibold tabular-nums">{naira(r.list)}</td>
                </tr>
              ))}
              {samples.length > 0 && (
                <tr className="border-b border-line align-top">
                  <td className="py-3.5 pr-4">
                    <span className="block tracking-[0.02em] uppercase">Free samples</span>
                    <span className="mt-1 block text-[12px] text-soft">
                      {samples.length > 1 ? `${samples.slice(0, -1).join(", ")} and ${samples.at(-1)}` : samples[0]}
                      {sampleMl ? `, ${sampleMl} ml ${samples.length > 1 ? "each" : ""}` : ""}
                    </span>
                  </td>
                  <td className="py-3.5 text-right font-semibold tabular-nums">{naira(0)}</td>
                </tr>
              )}
            </tbody>
          </table>

          <dl className="flex flex-col text-[13px]">
            <Row label="Subtotal" value={naira(listSubtotal)} />
            {saving > 0 && <Row label={savingLabel} value={`−${naira(saving)}`} />}
            {order.discount > 0 && <Row label={`Code${order.discountCode ? ` ${order.discountCode}` : ""}`} value={`−${naira(order.discount)}`} />}
            <Row label={method} value={order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)} />
            {order.giftWrap > 0 && <Row label="Gift wrap" value={naira(order.giftWrap)} />}
            <div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-3">
              <dt className="font-medium tracking-[0.03em] uppercase">Total paid</dt>
              <dd className="text-[22px] font-medium tabular-nums lg:text-[24px]">{naira(order.total)}</dd>
            </div>
            {refunded > 0 && (
              <>
                <div className="flex justify-between gap-4 pt-2 text-caramel">
                  <dt>Refunded</dt>
                  <dd className="tabular-nums">−{naira(refunded)}</dd>
                </div>
                <div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-3">
                  <dt className="font-medium tracking-[0.03em] uppercase">Balance</dt>
                  <dd className="text-[20px] font-medium tabular-nums">{naira(Math.max(0, order.total - refunded))}</dd>
                </div>
              </>
            )}
          </dl>

          <div className="flex flex-col gap-1.5 text-[12px] leading-[1.5] text-soft">
            {notes.map((n) => <p key={n}>{n}</p>)}
          </div>
        </article>

        <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-center text-[13px] text-soft print:hidden">
          <span>Something wrong on this receipt?</span>
          {links.whatsapp && <a href={links.whatsapp} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">Chat on WhatsApp</a>}
          {links.email ? (
            <a href={links.email} className="text-ink underline underline-offset-2">Email us</a>
          ) : (
            <Link href={`/contact?order=${order.number}`} className="text-ink underline underline-offset-2">Message us</Link>
          )}
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
