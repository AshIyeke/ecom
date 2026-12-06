import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/admin/session";
import { CODE_TYPE_LABEL, getDiscount } from "@/lib/admin/data/extras";
import { AdminHeader, Panel, Pill, Table } from "@/components/admin/ui";
import { DiscountForm, ToggleDiscount } from "@/components/admin/extras-forms";
import { dateTime, naira } from "@/lib/format";

export const metadata = { title: "Discount code" };

export default async function DiscountPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await getDiscount(id);
  if (!c) notFound();
  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/discounts" className="underline underline-offset-4">Discounts</Link></p>
      <AdminHeader eyebrow={CODE_TYPE_LABEL[c.type]} title={c.code}
        actions={<><Pill tone={c.active ? "good" : "neutral"}>{c.active ? "On" : "Off"}</Pill><ToggleDiscount id={c.id} active={c.active} /></>}>
        Used {c.uses} {c.uses === 1 ? "time" : "times"}{c.email ? ` · for ${c.email}` : ""}
      </AdminHeader>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1fr]">
        <Panel title="Rules"><DiscountForm code={c} /></Panel>
        <div>
          <h2 className="mb-4 text-eyebrow !text-ink">Orders that used it</h2>
          <Table head={["Order", "Took off", "When"]} empty="Not used yet.">
            {c.redemptions.map((r, i) => {
              const n = (r.orders as unknown as { number: string } | null)?.number;
              return (
                <tr key={i}>
                  <td>{n ? <Link href={`/admin/orders/${n}`} className="underline underline-offset-4">{n}</Link> : "—"}<p className="text-meta font-normal text-soft">{r.email}</p></td>
                  <td className="tabular-nums">{naira(r.amount_ngn)}</td>
                  <td className="text-soft">{dateTime(r.created_at)}</td>
                </tr>
              );
            })}
          </Table>
        </div>
      </div>
    </>
  );
}
