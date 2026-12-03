import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOrderForViewer } from "@/lib/data/orders";
import { orderToken } from "@/lib/order-link";
import { AutoRefresh } from "@/components/order/auto-refresh";
import { Countdown, CopyButton } from "@/components/checkout/transfer-parts";
import { naira, timeOnly } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Pay by bank transfer", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TransferPage({ searchParams }: { searchParams: Promise<{ order?: string; t?: string }> }) {
  const { order: number, t } = await searchParams;
  if (!number) notFound();
  const order = await getOrderForViewer(number, t);
  if (!order) notFound();
  if (order.status !== "awaiting_payment") redirect(`/order/${order.number}/thanks?t=${orderToken(order.number)}`);

  const acct = order.transferAccount;
  if (!acct) redirect("/checkout");

  return (
    <div className="px-edge py-section mx-auto max-w-xl">
      <AutoRefresh seconds={10} stopAfter={200} />
      <p className="text-eyebrow">Order {order.number}</p>
      <h1 className="text-h2 mt-3">Transfer {naira(order.total)}</h1>
      <p className="text-body-lg mt-4 text-soft">
        Send the exact amount to this account from any Nigerian bank app. It&rsquo;s for this order only.
      </p>

      <dl className="mt-8 border border-ink">
        <div className="flex items-center justify-between gap-4 border-b border-line p-5">
          <div>
            <dt className="text-meta font-normal text-soft">Account number</dt>
            <dd className="tabular mt-1 text-[24px] font-medium tracking-[0.04em]">{acct.accountNumber}</dd>
          </div>
          <CopyButton value={acct.accountNumber} label="Copy account number" />
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-line p-5">
          <div>
            <dt className="text-meta font-normal text-soft">Amount</dt>
            <dd className="tabular mt-1 text-[20px] font-semibold">{naira(order.total)}</dd>
          </div>
          <CopyButton value={String(order.total)} label="Copy amount" />
        </div>
        <div className="grid grid-cols-2 gap-4 p-5">
          <div>
            <dt className="text-meta font-normal text-soft">Bank</dt>
            <dd className="mt-1 text-body">{acct.bank}</dd>
          </div>
          <div>
            <dt className="text-meta font-normal text-soft">Account name</dt>
            <dd className="mt-1 text-body">{acct.accountName}</dd>
          </div>
        </div>
      </dl>

      <div className="mt-6 bg-panel p-5 text-body">
        <p>
          We&rsquo;re holding your items until <b className="font-medium">{timeOnly(acct.expiresAt)}</b>: <Countdown until={acct.expiresAt} />.
        </p>
        <p className="mt-2 text-soft">This page moves on by itself once the money lands, usually within a minute. You&rsquo;ll get an email too.</p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="secondary"><Link href="/checkout">Pay another way</Link></Button>
      </div>
    </div>
  );
}
