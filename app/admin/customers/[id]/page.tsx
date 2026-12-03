import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/admin/session";
import { getCustomer } from "@/lib/admin/data/extras";
import { AdminHeader, Kpi, Panel, Pill, Table } from "@/components/admin/ui";
import { CustomerNoteForm } from "@/components/admin/extras-forms";
import { STATUS_LABEL } from "@/components/order/order-parts";
import { RETURN_STATUS_LABEL } from "@/lib/admin/data/returns";
import { dateTime, naira, shortDate } from "@/lib/format";

export const metadata = { title: "Customer" };

type Consent = { email?: boolean; sms?: boolean; whatsapp?: boolean };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await getCustomer(id);
  if (!c) notFound();
  const mc = (c.marketing_consent ?? {}) as Consent;
  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/customers" className="underline underline-offset-4">Customers</Link></p>
      <AdminHeader eyebrow={c.customer_number ?? "Customer"} title={c.name}>
        {c.email}{c.phone ? ` · ${c.phone}` : ""} · joined {shortDate(c.created_at)}
      </AdminHeader>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Spent" value={naira(c.spent)} note={`${c.paidCount} paid ${c.paidCount === 1 ? "order" : "orders"}`} />
        <Kpi label="Returns" value={c.returns.length} />
        <Kpi label="Saved perfumes" value={c.savedCount} note={`${c.alertCount} stock alerts waiting`} />
        <Kpi label="Reviews" value={c.reviewCount} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <div>
            <h2 className="mb-4 text-eyebrow !text-ink">Orders</h2>
            <Table head={["Order", "Placed", "Status", "Total"]} empty="No orders yet.">
              {c.orders.map((o) => (
                <tr key={o.number} className="hover:bg-panel">
                  <td><Link href={`/admin/orders/${o.number}`} className="underline-offset-4 hover:underline">{o.number}</Link></td>
                  <td className="text-soft">{o.placed_at ? dateTime(o.placed_at) : "—"}</td>
                  <td>{STATUS_LABEL[o.status] ?? o.status}</td>
                  <td className="font-semibold tabular-nums">{naira(o.total_ngn)}</td>
                </tr>
              ))}
            </Table>
          </div>
          {c.returns.length > 0 && (
            <div>
              <h2 className="mb-4 text-eyebrow !text-ink">Returns</h2>
              <Table head={["Return", "Asked", "Status", "Refund"]}>
                {c.returns.map((r) => (
                  <tr key={r.number}>
                    <td><Link href={`/admin/returns/${r.number}`} className="underline underline-offset-4">{r.number}</Link></td>
                    <td className="text-soft">{shortDate(r.requested_at)}</td>
                    <td>{RETURN_STATUS_LABEL[r.status] ?? r.status}</td>
                    <td className="tabular-nums">{r.refund_ngn ? naira(r.refund_ngn) : "—"}</td>
                  </tr>
                ))}
              </Table>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Staff note"><CustomerNoteForm userId={c.id} note={c.staff_notes} /></Panel>
          <Panel title="Messages they agreed to">
            <p className="flex flex-wrap gap-2">
              {(["email", "sms", "whatsapp"] as const).map((ch) => <Pill key={ch} tone={mc[ch] ? "good" : "neutral"}>{ch === "sms" ? "SMS" : ch === "whatsapp" ? "WhatsApp" : "Email"}: {mc[ch] ? "yes" : "no"}</Pill>)}
            </p>
            {c.consent.length > 0 && (
              <ul className="mt-4 flex flex-col gap-1 text-meta font-normal text-soft">
                {c.consent.slice(0, 6).map((l, i) => <li key={i}>{shortDate(l.created_at)} · {l.channel ?? l.purpose} {l.granted ? "on" : "off"}{l.source ? ` (${l.source})` : ""}</li>)}
              </ul>
            )}
          </Panel>
          <Panel title="Addresses">
            {c.addresses.length ? (
              <ul className="flex flex-col gap-4">
                {c.addresses.map((a) => (
                  <li key={a.id} className="text-body">
                    <span className="font-medium">{a.label}</span>{a.is_default && <span className="text-soft"> · default</span>}
                    <span className="block text-soft">{[a.street, a.area, a.lga, a.state].filter(Boolean).join(", ")}</span>
                    {a.landmark && <span className="block text-meta font-normal text-soft">Near {a.landmark}</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="text-body text-soft">None saved.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
