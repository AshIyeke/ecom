import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderForViewer } from "@/lib/data/orders";
import { confirmPayment } from "@/lib/payments/confirm";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { OrderLines, DeliveryBlock } from "@/components/order/order-parts";
import { AutoRefresh } from "@/components/order/auto-refresh";
import { Button } from "@/components/ui/button";
import { naira } from "@/lib/format";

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

  const [settings, supabase] = await Promise.all([getSettings(), createClient()]);
  const { data: auth } = await supabase.auth.getUser();
  const method = settings.delivery.methods.find((m) => m.id === order.deliveryMethod);

  if (order.status === "awaiting_payment") {
    return (
      <div className="px-edge py-section mx-auto max-w-2xl">
        <AutoRefresh seconds={6} />
        <p className="text-eyebrow">Order {order.number}</p>
        <h1 className="text-h2 mt-3">We&rsquo;re confirming your payment</h1>
        <p className="text-body-lg mt-4 text-soft">
          This usually takes a few seconds. This page updates by itself. If you closed the payment page before paying, your bag is still saved.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="secondary"><Link href="/checkout">Try paying again</Link></Button>
          <Button asChild variant="ghost"><Link href="/contact">Contact us</Link></Button>
        </div>
      </div>
    );
  }

  if (order.status === "cancelled") {
    return (
      <div className="px-edge py-section mx-auto max-w-2xl">
        <p className="text-eyebrow">Order {order.number}</p>
        <h1 className="text-h2 mt-3">This order was cancelled</h1>
        <p className="text-body-lg mt-4 text-soft">{order.cancelReason ?? "It wasn't paid in time."} Nothing was charged. Your bag is still saved.</p>
        <Button asChild className="mt-8"><Link href="/bag">Go to your bag</Link></Button>
      </div>
    );
  }

  return (
    <div className="px-edge pt-10 pb-section lg:pt-16">
      <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <p className="text-eyebrow">Order {order.number}</p>
          <h1 className="text-h2 mt-3">Thank you{order.firstName ? `, ${order.firstName}` : ""}</h1>
          <p className="text-body-lg mt-4 text-soft">
            We&rsquo;ve got your order and {naira(order.total)} payment. A confirmation is on its way to <b className="font-medium text-ink">{order.email}</b>.
          </p>

          <div className="mt-10 bg-sage-bg p-6 text-sage">
            <p className="text-btn-sm">What happens next</p>
            <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-body">
              <li>We pack your order and check every seal.</li>
              {order.deliveryMethod === "pickup" ? (
                <li>We email you when it&rsquo;s ready to collect from {settings.atelier?.address}.</li>
              ) : (
                <li>
                  {method?.id === "same-day"
                    ? `A rider brings it ${method.window ?? "this evening"}. We send their name and number when they set off.`
                    : method?.id === "next-day"
                      ? `A rider brings it tomorrow, ${method.window ?? "during the day"}.`
                      : `It arrives in ${method?.days ?? "a few working days"}. We email tracking when it ships.`}
                </li>
              )}
              <li>Ten days later we ask how it wears. Tell us honestly.</li>
            </ol>
          </div>

          <div className="mt-10">
            <DeliveryBlock order={order} atelierAddress={settings.atelier?.address} />
          </div>

          {!auth.user && (
            <div className="mt-10 border border-line p-6">
              <p className="text-btn-sm">Keep track of this order</p>
              <p className="mt-2 text-body text-soft">Sign in with {order.email} and this order appears in your account. No password, just a code by email.</p>
              <Button asChild variant="secondary" size="sm" className="mt-4">
                <Link href={`/account/sign-in?email=${encodeURIComponent(order.email)}`}>Sign in with a code</Link>
              </Button>
            </div>
          )}
        </div>
        <aside className="bg-panel p-6 lg:p-8 lg:self-start">
          <h2 className="text-btn-lg mb-4">Your order</h2>
          <OrderLines order={order} />
          <Button asChild variant="secondary" size="sm" block className="mt-6">
            <Link href="/shop">Continue shopping</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
