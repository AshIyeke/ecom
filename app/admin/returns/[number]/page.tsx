import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaff } from "@/lib/admin/session";
import { getAdminReturn, RETURN_STATUS_LABEL } from "@/lib/admin/data/returns";
import { AdminHeader, Panel, Pill } from "@/components/admin/ui";
import { DecideReturn, ReceiveReturn, RefundReturn } from "@/components/admin/return-actions";
import { KIND_LABEL, type ReturnKind } from "@/lib/domain/returns";
import { dateTime, naira, shortDate, sizeLabel } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }) {
  return { title: (await params).number };
}

export default async function AdminReturn({ params }: { params: Promise<{ number: string }> }) {
  const staff = await getStaff();
  const r = await getAdminReturn((await params).number);
  if (!r) notFound();
  const o = r.orders as unknown as { id: string; number: string; first_name: string | null; last_name: string | null; email: string; phone: string | null; delivered_at: string | null } | null;
  const lines = (r.return_lines ?? []).map((l) => {
    const ol = l.order_lines as unknown as { name: string; size_ml: number | null; sku: string | null; unit_price_ngn: number } | null;
    return { id: l.id, qty: l.qty, label: `${l.qty > 1 ? `${l.qty} × ` : ""}${ol?.name ?? "Item"}${ol?.size_ml ? `, ${sizeLabel(ol.size_ml)}` : ""}`, sku: ol?.sku, price: (ol?.unit_price_ngn ?? 0) * l.qty };
  });
  const check = r.received_check as { sealed?: boolean; note?: string | null; lines?: Record<string, string> } | null;
  const canRefund = staff.role !== "fulfilment";

  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/returns" className="underline underline-offset-4">Returns</Link></p>
      <AdminHeader eyebrow={`Asked ${dateTime(r.requested_at)}`} title={r.number} actions={<Pill tone={r.status === "requested" ? "warn" : "ink"}>{RETURN_STATUS_LABEL[r.status]}</Pill>} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          {r.status === "requested" && (
            <Panel title="Decide">
              <p className="mb-4 text-body text-soft">
                {r.method === "atelier" ? "If approved, the shopper has a week to drop it at the atelier." : "If approved, book the pickup with the rider and tell the shopper the time."}
              </p>
              <DecideReturn returnId={r.id} />
            </Panel>
          )}
          {r.status === "approved" && (
            <Panel title="When it arrives">
              <ReceiveReturn returnId={r.id} lines={lines.map((l) => ({ id: l.id, label: l.label }))} />
            </Panel>
          )}
          {r.status === "received" && (
            <Panel title="Refund">
              {canRefund ? (
                <RefundReturn returnId={r.id} suggested={r.refund_ngn ?? lines.reduce((s, l) => s + l.price, 0)} refundTo={r.refund_to} />
              ) : (
                <p className="text-body text-soft">A manager or the owner sends the refund.</p>
              )}
            </Panel>
          )}

          <Panel title="What they're sending back">
            <ul className="flex flex-col divide-y divide-line">
              {lines.map((l) => (
                <li key={l.id} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-body">{l.label}</p>
                    <p className="text-meta font-normal text-soft">{l.sku}</p>
                    {check?.lines?.[l.id] && <p className="mt-1 text-meta">{check.lines[l.id] === "restock" ? "Back on the shelf" : "Written off"}</p>}
                  </div>
                  <p className="font-semibold tabular-nums">{naira(l.price)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-4 text-body">
              {r.method_fee_ngn > 0 && <><dt className="text-soft">{r.method === "rider_pickup" ? "Pickup fee" : "Fee"}</dt><dd className="text-right tabular-nums">−{naira(r.method_fee_ngn)}</dd></>}
              <dt className="font-medium">Refund due</dt><dd className="text-right font-semibold tabular-nums">{r.refund_ngn != null ? naira(r.refund_ngn) : "—"}</dd>
              <dt className="text-meta font-normal text-soft">Asked to refund to</dt><dd className="text-right text-meta font-normal text-soft">{r.refund_to.replace("_", " ")}</dd>
            </dl>
          </Panel>

          <Panel title="Reason">
            <p className="text-body font-medium">{KIND_LABEL[r.kind as ReturnKind] ?? r.kind}</p>
            {r.reason_detail && <p className="mt-2 text-body whitespace-pre-line">{r.reason_detail}</p>}
            <p className="mt-2 text-meta font-normal text-soft">Condition stated: {r.condition}</p>
            {r.photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {r.photos.map((src, i) => (
                  <li key={i}>
                    <a href={src} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs from a private bucket */}
                      <img src={src} alt={`Photo ${i + 1} from the shopper`} className="size-full object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {check && (
            <Panel title="Received check">
              <p className="text-body">{check.sealed ? "Cellophane sealed" : "Opened or damaged"}</p>
              {check.note && <p className="mt-1 text-body text-soft">{check.note}</p>}
            </Panel>
          )}

          <Panel title="History">
            <ol className="flex flex-col gap-3">
              {r.events.map((e, i) => (
                <li key={i} className="grid grid-cols-[140px_1fr] gap-4 text-body">
                  <span className="text-meta font-normal text-soft tabular-nums">{dateTime(e.created_at)}</span>
                  <span>{RETURN_STATUS_LABEL[e.to_status]}{e.note && <span className="block text-meta font-normal text-soft">{e.note}</span>}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title="Order">
            <Link href={`/admin/orders/${o?.number}`} className="text-body font-medium underline underline-offset-4">{o?.number}</Link>
            {o?.delivered_at && <p className="mt-1 text-meta font-normal text-soft">Delivered {shortDate(o.delivered_at)}</p>}
          </Panel>
          <Panel title="Customer">
            <p className="text-body font-medium">{[o?.first_name, o?.last_name].filter(Boolean).join(" ")}</p>
            <p className="text-body"><a href={`mailto:${r.email ?? o?.email}`} className="underline underline-offset-4">{r.email ?? o?.email}</a></p>
            {o?.phone && <p className="text-body"><a href={`tel:${o.phone}`} className="underline underline-offset-4">{o.phone}</a></p>}
          </Panel>
          <Panel title={r.method === "atelier" ? "Drop-off at the atelier" : "Rider pickup"}>
            {r.drop_off_by && <p className="text-body">By {shortDate(r.drop_off_by)}</p>}
            {r.pickup_at && <p className="text-body">Pickup {dateTime(r.pickup_at)}</p>}
            {!r.drop_off_by && !r.pickup_at && <p className="text-body text-soft">{r.status === "requested" ? "Set once approved." : "No date recorded."}</p>}
          </Panel>
          {r.refunds.length > 0 && (
            <Panel title="Refunds">
              <ul className="flex flex-col gap-2">
                {r.refunds.map((f, i) => (
                  <li key={i} className="text-body">
                    <span className="font-semibold tabular-nums">{naira(f.amount_ngn)}</span>{" "}
                    {f.destination === "store_credit" ? `store credit ${f.store_credit_code}` : f.destination === "bank_transfer" ? "refunded by hand" : "to original payment"}
                    <span className="block text-meta font-normal text-soft">{f.status} · {dateTime(f.created_at)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
