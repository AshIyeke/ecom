import Link from "next/link";
import { getStaff } from "@/lib/admin/session";
import { listReturns, RETURN_STATUS_LABEL, RETURN_TABS } from "@/lib/admin/data/returns";
import { AdminHeader, Pill, Table, Tabs } from "@/components/admin/ui";
import { KIND_LABEL, type ReturnKind } from "@/lib/domain/returns";
import { naira, shortDate } from "@/lib/format";

export const metadata = { title: "Returns" };

export default async function AdminReturns({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await getStaff();
  const { rows, tab, counts } = await listReturns((await searchParams).tab ?? "new");
  return (
    <>
      <AdminHeader eyebrow="Sell" title="Returns" />
      <Tabs active={tab} items={RETURN_TABS.map((t) => ({ key: t.key, label: t.label, href: `/admin/returns?tab=${t.key}`, count: counts[t.key] }))} />
      <Table head={["Return", "Order", "Customer", "Why", "Items", "Refund", "Asked", "Status"]} empty="No returns here.">
        {rows.map((r) => {
          const o = r.orders as unknown as { number: string; first_name: string | null; last_name: string | null; email: string } | null;
          return (
            <tr key={r.id} className="hover:bg-panel">
              <td><Link href={`/admin/returns/${r.number}`} className="font-medium underline-offset-4 hover:underline">{r.number}</Link></td>
              <td><Link href={`/admin/orders/${o?.number}`} className="underline-offset-4 hover:underline">{o?.number}</Link></td>
              <td>{[o?.first_name, o?.last_name].filter(Boolean).join(" ") || o?.email}</td>
              <td>{KIND_LABEL[r.kind as ReturnKind] ?? r.kind}</td>
              <td className="tabular-nums">{(r.return_lines ?? []).reduce((s, l) => s + l.qty, 0)}</td>
              <td className="font-semibold tabular-nums">{r.refund_ngn != null ? naira(r.refund_ngn) : "—"}</td>
              <td className="whitespace-nowrap text-soft">{shortDate(r.requested_at)}</td>
              <td><Pill tone={r.status === "requested" ? "warn" : r.status === "refunded" ? "good" : r.status === "declined" || r.status === "written_off" ? "neutral" : "ink"}>{RETURN_STATUS_LABEL[r.status]}</Pill></td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
