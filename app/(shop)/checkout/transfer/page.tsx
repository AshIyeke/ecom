import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getOrderForViewer } from "@/lib/data/orders";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { confirmPayment } from "@/lib/payments/confirm";
import { createClient } from "@/lib/supabase/server";
import { orderToken } from "@/lib/order-link";
import { AutoRefresh } from "@/components/order/auto-refresh";
import { OrderConfirmation } from "@/components/order/confirmation";
import { TransferPanel } from "@/components/checkout/payment-window";
import { friendlyTime } from "@/lib/format";

export const metadata: Metadata = { title: "Pay by bank transfer", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Waiting for a bank transfer (Figma 577:5404 / 577:5632): the confirmation layout with the payment window open. */
export default async function TransferPage({ searchParams }: { searchParams: Promise<{ order?: string; t?: string; sent?: string }> }) {
  const { order: number, t, sent } = await searchParams;
  if (!number) notFound();
  let order = await getOrderForViewer(number, t);
  if (!order) notFound();

  // "I've sent it": ask Paystack straight away instead of waiting for the webhook.
  if (sent && order.status === "awaiting_payment" && order.paymentReference) {
    await confirmPayment(order.paymentReference).catch((e) => console.error("confirm on transfer", e));
    order = (await getOrderForViewer(number, t))!;
  }
  if (order.status !== "awaiting_payment") redirect(`/order/${order.number}/thanks?t=${orderToken(order.number)}`);

  const acct = order.transferAccount;
  if (!acct) redirect("/checkout");

  const [settings, catalogue, supabase] = await Promise.all([getSettings(), getCatalogue(), createClient()]);
  const { data: auth } = await supabase.auth.getUser();
  const [day, time] = friendlyTime(acct.expiresAt).split(", ");
  const holdEnds = day === "Today" ? `${time} today` : `${time}, ${day}`;

  return (
    <>
      <AutoRefresh seconds={10} stopAfter={200} />
      <OrderConfirmation
        order={order}
        settings={settings}
        catalogue={catalogue}
        signedIn={!!auth.user}
        mode="transfer"
        transfer={<TransferPanel number={order.number} total={order.total} account={acct} holdEnds={holdEnds} sent={!!sent} />}
      />
    </>
  );
}
