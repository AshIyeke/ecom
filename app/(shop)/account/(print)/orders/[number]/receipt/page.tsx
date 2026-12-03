import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser, getRefunds } from "@/lib/data/account";
import { getOrderForViewer } from "@/lib/data/orders";
import { getSettings } from "@/lib/data/settings";
import { Logo } from "@/components/layout/logo";
import { naira, shortDate, sizeLabel } from "@/lib/format";
import { PrintButton } from "./print-button";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Receipt ${number.toUpperCase()}`, robots: { index: false } };
}

const PAYMENT_LABEL: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD" };

export default async function ReceiptPage({ params }: Props) {
  const { number } = await params;
  await getAccountUser(`/account/orders/${number}/receipt`);
  const [order, settings] = await Promise.all([getOrderForViewer(number), getSettings()]);
  if (!order || !order.paidAt) notFound();
  const refunds = (await getRefunds(order.id)).filter((r) => r.status === "processed");
  const refunded = refunds.reduce((n, r) => n + r.amount, 0);
  const parents = order.lines.filter((l) => !l.parentId);
  const vatRate = settings.vat?.rate ?? 0.075;

  return (
    <div className="px-edge pt-8 pb-section print:p-0">
      <div className="mx-auto max-w-[720px]">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link href={`/account/orders/${order.number}`} className="text-body underline underline-offset-4">Back to order</Link>
          <PrintButton />
        </div>

        <article className="border border-line p-6 sm:p-10 print:border-0 print:p-0">
          <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
            <div>
              <Logo />
              <p className="mt-3 text-meta font-normal text-soft">{settings.atelier?.address}</p>
            </div>
            <div className="text-right">
              <p className="text-eyebrow">Receipt</p>
              <p className="mt-2 text-title">{order.number}</p>
              <p className="text-meta font-normal text-soft">Paid {shortDate(order.paidAt)}</p>
            </div>
          </header>

          <section className="grid gap-6 border-b border-line py-6 text-body sm:grid-cols-2">
            <div>
              <p className="text-meta font-normal text-soft">Billed to</p>
              <p className="mt-1">{[order.firstName, order.lastName].filter(Boolean).join(" ")}</p>
              <p>{order.email}</p>
            </div>
            <div>
              <p className="text-meta font-normal text-soft">Payment</p>
              <p className="mt-1">{PAYMENT_LABEL[order.paymentMethod ?? ""] ?? "—"}</p>
              {order.paymentReference && <p className="text-meta font-normal text-soft">Ref {order.paymentReference}</p>}
            </div>
          </section>

          <table className="w-full text-body">
            <caption className="sr-only">Items</caption>
            <thead>
              <tr className="border-b border-line text-left text-meta text-soft">
                <th scope="col" className="py-3 font-medium">Item</th>
                <th scope="col" className="py-3 text-right font-medium">Qty</th>
                <th scope="col" className="py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {parents.map((l) => (
                <tr key={l.id} className="border-b border-line align-top">
                  <td className="py-3 pr-4">
                    {l.name}
                    {l.sizeMl && <span className="block text-meta font-normal text-soft">{sizeLabel(l.sizeMl, l.isFreeSample)}</span>}
                    {order.lines.filter((c) => c.parentId === l.id).map((c) => (
                      <span key={c.id} className="block text-meta font-normal text-soft">{c.name}</span>
                    ))}
                  </td>
                  <td className="tabular py-3 text-right">{l.qty}</td>
                  <td className="tabular py-3 text-right">{l.isFreeSample ? "Free" : naira(l.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="ml-auto mt-4 max-w-[320px] text-body">
            <Row label="Subtotal" value={naira(order.subtotal)} />
            {order.discount > 0 && <Row label={`Discount${order.discountCode ? ` (${order.discountCode})` : ""}`} value={`-${naira(order.discount)}`} />}
            <Row label="Delivery" value={order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)} />
            {order.giftWrap > 0 && <Row label="Gift wrap" value={naira(order.giftWrap)} />}
            <div className="mt-2 flex justify-between border-t border-ink pt-3 font-semibold">
              <dt>Total paid</dt>
              <dd className="tabular">{naira(order.total)}</dd>
            </div>
            {refunded > 0 && <Row label="Refunded" value={`-${naira(refunded)}`} />}
          </dl>

          <p className="mt-8 border-t border-line pt-4 text-meta font-normal text-soft">
            Prices include VAT at {(vatRate * 100).toFixed(1).replace(/\.0$/, "")}%. VAT in this order: {naira(order.vatIncluded)}.
            {order.status === "cancelled" || order.status === "refunded" ? " This order was refunded." : ""}
          </p>
        </article>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1">
      <dt>{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}
