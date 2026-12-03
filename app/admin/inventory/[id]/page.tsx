import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaff } from "@/lib/admin/session";
import { getVariantStock } from "@/lib/admin/data/inventory";
import { AdminHeader, Kpi, Panel, Table } from "@/components/admin/ui";
import { AdjustForm, TransferForm } from "@/components/admin/stock-forms";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Stock" };

const REASON: Record<string, string> = {
  received: "Received", sold: "Sold", returned: "Returned", damaged: "Damaged", tester: "Tester", decanted: "Decanted",
  transferred: "Transferred", count: "Stock count", reserved_release: "Hold released",
};

export default async function VariantStock({ params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const v = await getVariantStock(id);
  if (!v) notFound();
  const where = Object.fromEntries(v.locations.map((l) => [l.id, l.name]));

  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/inventory" className="underline underline-offset-4">Inventory</Link></p>
      <AdminHeader eyebrow={v.sku} title={v.name}
        actions={staff.role !== "fulfilment" && <Link href={`/admin/products/${v.productId}`} className="self-center text-meta underline underline-offset-4">Edit product</Link>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {v.locations.map((l) => <Kpi key={l.id} label={l.name} value={v.at[l.id] ?? 0} note="on hand" />)}
        <Kpi label="Held for unpaid orders" value={v.reserved} />
        <Kpi label="Free to sell" value={v.available} note={`Reorder at ${v.reorder}`} alert={v.available < v.reorder} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Record a movement"><AdjustForm variantId={v.id} locations={v.locations} /></Panel>
        <Panel title="Move between places"><TransferForm variantId={v.id} locations={v.locations} /></Panel>
      </div>

      <h2 className="mt-10 mb-4 text-eyebrow !text-ink">Movements</h2>
      <Table head={["When", "What", "Where", "Units", "Note"]} empty="No movements yet.">
        {v.moves.map((m) => (
          <tr key={m.id}>
            <td className="whitespace-nowrap text-soft">{dateTime(m.created_at)}</td>
            <td>{REASON[m.reason] ?? m.reason}{(m.orders as unknown as { number: string } | null)?.number && <> · <Link href={`/admin/orders/${(m.orders as unknown as { number: string }).number}`} className="underline underline-offset-4">{(m.orders as unknown as { number: string }).number}</Link></>}</td>
            <td>{where[m.location_id] ?? m.location_id}</td>
            <td className={`font-semibold tabular-nums ${m.qty < 0 ? "text-berry" : ""}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
            <td className="text-soft">{m.note}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
