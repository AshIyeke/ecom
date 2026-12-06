import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaff } from "@/lib/admin/session";
import { METHOD_LABEL } from "@/lib/admin/nav";
import { getAdminOrder } from "@/lib/admin/data/orders";
import { staffMoves } from "@/lib/domain/order-status";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { StatusBadge, STATUS_LABEL } from "@/components/order/order-parts";
import { DeliveryForm, OrderMoves, PaymentTools, RefundCancelled, ResendForm, StaffNoteForm } from "@/components/admin/order-actions";
import { orderToken, siteUrl } from "@/lib/order-link";
import { dateTime, naira, sizeLabel } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }) {
  return { title: (await params).number };
}

const PAY: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD" };
const SOURCE: Record<string, string> = { web: "the shop", whatsapp: "WhatsApp", phone: "a phone call", pos: "in person", instagram: "Instagram", admin: "staff" };
const PROVIDER: Record<string, string> = { paystack: "Paystack", manual: "Recorded by staff", none: "No payment needed" };

export default async function AdminOrder({ params }: { params: Promise<{ number: string }> }) {
  const staff = await getStaff();
  const o = await getAdminOrder((await params).number.toUpperCase());
  if (!o) notFound();
  const moves = staffMoves(o.status, o.deliveryMethod);
  const name = [o.firstName, o.lastName].filter(Boolean).join(" ");
  const paid = o.payments.find((p) => p.status === "success");
  const refunded = o.refunds.filter((r) => r.status !== "failed").reduce((s, r) => s + r.amount_ngn, 0);
  const resend = [
    ...(["paid", "packed", "with_rider", "ready_to_collect", "delivered"].includes(o.status) ? [{ value: "order_confirmed", label: "Order confirmed" }] : []),
    ...(o.status === "awaiting_payment" ? [{ value: "payment_link", label: "Payment link" }] : []),
    ...(o.status === "awaiting_payment" && o.paymentMethod === "bank_transfer" && o.source === "web" ? [{ value: "awaiting_transfer", label: "Transfer details" }] : []),
    ...(o.status === "with_rider" ? [{ value: "out_for_delivery", label: "Out for delivery" }] : []),
    ...(o.status === "ready_to_collect" ? [{ value: "ready_to_collect", label: "Ready to collect" }] : []),
  ];
  const isManager = staff.role !== "fulfilment";
  const top = o.lines.filter((l) => !l.parentId);
  const kids = (id: string) => o.lines.filter((l) => l.parentId === id);

  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/orders" className="underline underline-offset-4">Orders</Link></p>
      <AdminHeader
        eyebrow={`Placed ${dateTime(o.placedAt)}`}
        title={o.number}
        actions={<>
          <StatusBadge status={o.status} />
          <Link href={`/admin/orders/pick-list?ids=${o.id}`} target="_blank" className="self-center text-meta underline underline-offset-4">Pick list</Link>
        </>}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Next step">
            <OrderMoves orderId={o.id} moves={moves} canCancel={isManager} wasPaid={o.status === "paid"} />
            {o.status === "cancelled" && isManager && o.paidAt && refunded < o.total && (
              <div className="mt-6 border-t border-line pt-6"><RefundCancelled orderId={o.id} /></div>
            )}
          </Panel>

          <Panel title="Items">
            <ul className="flex flex-col divide-y divide-line">
              {top.map((l) => (
                <li key={l.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-body">
                      {l.qty > 1 && <span className="font-semibold">{l.qty} × </span>}{l.name}
                      {l.sizeMl ? <span className="text-soft">, {sizeLabel(l.sizeMl)}</span> : null}
                      
                    </p>
                    <p className="text-meta font-normal text-soft">{o.skuFor(l.id) ?? ""}</p>
                    {kids(l.id).map((k) => (
                      <p key={k.id} className="text-meta font-normal text-soft">· {k.qty > 1 ? `${k.qty} × ` : ""}{k.name}{k.sizeMl ? `, ${sizeLabel(k.sizeMl)}` : ""} <span className="text-soft/70">{o.skuFor(k.id) ?? ""}</span></p>
                    ))}
                  </div>
                  <p className="shrink-0 font-semibold tabular-nums">{l.isFreeSample ? "Free" : naira(l.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-4 text-body">
              <dt className="text-soft">Subtotal</dt><dd className="text-right tabular-nums">{naira(o.subtotal)}</dd>
              {o.discount > 0 && <><dt className="text-soft">Discount{o.discountCode ? ` (${o.discountCode})` : ""}</dt><dd className="text-right tabular-nums">−{naira(o.discount)}</dd></>}
              {o.giftWrap > 0 && <><dt className="text-soft">Gift wrap</dt><dd className="text-right tabular-nums">{naira(o.giftWrap)}</dd></>}
              <dt className="text-soft">Delivery</dt><dd className="text-right tabular-nums">{o.deliveryFee ? naira(o.deliveryFee) : "Free"}</dd>
              <dt className="font-medium">Total</dt><dd className="text-right font-semibold tabular-nums">{naira(o.total)}</dd>
              <dt className="text-meta font-normal text-soft">VAT included</dt><dd className="text-right text-meta font-normal text-soft tabular-nums">{naira(o.vatIncluded)}</dd>
              {refunded > 0 && <><dt className="text-berry">Refunded</dt><dd className="text-right text-berry tabular-nums">−{naira(refunded)}</dd></>}
            </dl>
          </Panel>

          {o.deliveryMethod !== "pickup" && (
            <Panel title="Delivery">
              {o.deliveryFull?.failed_reason && <p className="mb-4 text-body text-berry">Last attempt failed: {o.deliveryFull.failed_reason}</p>}
              <DeliveryForm orderId={o.id} initial={{ courier: o.deliveryFull?.courier, riderFirstName: o.deliveryFull?.rider_first_name, riderPhone: o.deliveryFull?.rider_phone, trackingUrl: o.deliveryFull?.tracking_url }} />
            </Panel>
          )}

          <Panel title="History">
            <ol className="flex flex-col gap-3">
              {o.log.map((e, i) => (
                <li key={i} className="grid grid-cols-[140px_1fr] gap-4 text-body">
                  <span className="text-meta font-normal text-soft tabular-nums">{dateTime(e.created_at)}</span>
                  <span>
                    {e.to_status ? STATUS_LABEL[e.to_status] : e.kind}
                    <span className="text-meta font-normal text-soft"> · {e.actor_kind}</span>
                    {e.note && <span className="block text-meta font-normal text-soft">{e.note}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title="Customer">
            <p className="text-body font-medium">{name || "No name given"}</p>
            <p className="text-body"><a href={`mailto:${o.email}`} className="underline underline-offset-4">{o.email}</a></p>
            {o.phone && <p className="text-body"><a href={`tel:${o.phone}`} className="underline underline-offset-4">{o.phone}</a></p>}
            <p className="mt-2 text-meta font-normal text-soft">
              {o.userId ? "Has an account" : "Guest checkout"}{o.whatsappUpdates ? " · WhatsApp updates on" : ""}
            </p>
            {o.userId && isManager && <Link href={`/admin/customers/${o.userId}`} className="mt-3 inline-block text-meta underline underline-offset-4">Customer record</Link>}
          </Panel>

          <Panel title={o.deliveryMethod === "pickup" ? "Pickup at the atelier" : `${METHOD_LABEL[o.deliveryMethod] ?? o.deliveryMethod} delivery`}>
            {o.deliveryMethod === "pickup" && !o.deliveryDate && <p className="text-body">The shopper collects from the atelier once it is ready.</p>}
            {o.deliveryDate && <p className="text-body">{new Date(o.deliveryDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}{o.deliveryWindow ? `, ${o.deliveryWindow}` : ""}</p>}
            {o.address && (
              <address className="mt-2 text-body not-italic">
                {o.address.street}<br />{[o.address.area, o.address.state].filter(Boolean).join(", ")}
                {o.address.landmark && <span className="block text-meta font-normal text-soft">Landmark: {o.address.landmark}</span>}
              </address>
            )}
            {o.customerNote && <p className="mt-3 border-l-2 border-caramel pl-3 text-body">“{o.customerNote}”</p>}
          </Panel>

          {(o.gift.wrap || o.gift.message || o.gift.hide_prices) && (
            <Panel title="Gift">
              <ul className="flex flex-col gap-1 text-body">
                {o.gift.wrap && <li>Gift wrap</li>}
                {o.gift.hide_prices && <li className="font-medium">Hide prices in the box</li>}
              </ul>
              {o.gift.message && <p className="mt-3 border border-line p-3 text-body whitespace-pre-line">{o.gift.message}</p>}
            </Panel>
          )}

          <Panel title="Payment">
            <p className="text-body">{PAY[o.paymentMethod ?? ""] ?? o.paymentMethod ?? "Not chosen"}{o.paidAt ? `, paid ${dateTime(o.paidAt)}` : ""}</p>
            {o.source !== "web" && <p className="mt-1 text-meta font-normal text-soft">Taken by {SOURCE[o.source] ?? o.source}</p>}
            {paid && <p className="mt-1 text-meta font-normal break-all text-soft">{PROVIDER[paid.provider] ?? paid.provider} {paid.channel?.replace("_", " ") ?? ""} · {paid.reference}</p>}
            {o.payments.filter((p) => p.status !== "success").length > 0 && (
              <p className="mt-1 text-meta font-normal text-soft">{o.payments.filter((p) => p.status !== "success").length} unfinished attempt(s)</p>
            )}
            {o.status === "awaiting_payment" && (
              <PaymentTools orderId={o.id} link={`${siteUrl()}/pay/${o.number}?t=${orderToken(o.number)}`} canConfirm={isManager} />
            )}
            {o.refunds.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                {o.refunds.map((r) => (
                  <li key={r.id} className="text-body">
                    <span className="font-semibold tabular-nums">{naira(r.amount_ngn)}</span>{" "}
                    {r.destination === "store_credit" ? `store credit ${r.store_credit_code}` : r.destination === "bank_transfer" ? "refunded by hand" : "to original payment"}
                    <span className="block text-meta font-normal text-soft">{r.status} · {dateTime(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
            {o.returns.length > 0 && (
              <p className="mt-4 text-body">Return {o.returns.map((r) => <Link key={r.number} href={`/admin/returns/${r.number}`} className="underline underline-offset-4">{r.number}</Link>)}</p>
            )}
          </Panel>

          <Panel title="Messages"><ResendForm orderId={o.id} options={resend} /></Panel>
          <Panel title="Staff note"><StaffNoteForm orderId={o.id} initial={o.staffNotes} /></Panel>
        </div>
      </div>
    </>
  );
}
