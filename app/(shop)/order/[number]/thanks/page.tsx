import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOrderForViewer } from "@/lib/data/orders";
import { confirmPayment } from "@/lib/payments/confirm";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { OrderConfirmation } from "@/components/order/confirmation";
import { getCatalogue } from "@/lib/data/catalogue";
import { AutoRefresh } from "@/components/order/auto-refresh";
import { orderToken } from "@/lib/order-link";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; reference?: string; trxref?: string }> };

export default async function ThanksPage({ params, searchParams }: Props) {
  const { number } = await params;
  const sp = await searchParams;
  let order = await getOrderForViewer(number, sp.t);
  if (!order) notFound();

  // Back from Paystack: check with them directly rather than waiting for the webhook.
  const reference = sp.reference ?? sp.trxref ?? order.paymentReference;
  if (order.status === "awaiting_payment" && reference && reference === order.paymentReference) {
    await confirmPayment(reference).catch((e) => console.error("confirm on thanks", e));
    order = (await getOrderForViewer(number, sp.t))!;
  }

  const [settings, supabase, catalogue] = await Promise.all([getSettings(), createClient(), getCatalogue()]);
  const { data: auth } = await supabase.auth.getUser();

  if (order.status === "cancelled") {
    return (
      <div className="flex max-w-2xl flex-col gap-4 px-4 pt-8 pb-14 lg:px-12 lg:pt-18 lg:pb-30">
        <p className="text-[12px] font-medium tracking-[0.05em] text-caramel uppercase">Order {order.number}</p>
        <h1 className="text-[30px] leading-[1.05] font-light tracking-[-0.01em] uppercase lg:text-[52px]">This order was cancelled</h1>
        <p className="text-[15px] leading-[1.55] text-soft lg:text-[17px]">{order.cancelReason ?? "It wasn't paid in time."} Nothing was charged. Your bag is still saved.</p>
        <Link href="/bag" className="mt-4 flex h-[52px] items-center justify-center self-start bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">
          Go to your bag
        </Link>
      </div>
    );
  }

  // A transfer that hasn't landed belongs on the transfer page, with its account details.
  if (order.status === "awaiting_payment" && order.transferAccount) redirect(`/checkout/transfer?order=${order.number}&t=${orderToken(order.number)}`);

  return (
    <>
      {order.status === "awaiting_payment" && <AutoRefresh seconds={6} />}
      <OrderConfirmation
        order={order}
        settings={settings}
        catalogue={catalogue}
        signedIn={!!auth.user}
        mode={order.status === "awaiting_payment" ? "confirming" : "paid"}
      />
    </>
  );
}
