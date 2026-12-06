import Link from "next/link";
import { getStaff } from "@/lib/admin/session";
import { METHOD_LABEL } from "@/lib/admin/nav";
import { listOrders, orderTabCounts, PAGE_SIZE } from "@/lib/admin/data/orders";
import { ORDER_TABS } from "@/lib/domain/order-status";
import { AdminHeader, Table, Tabs } from "@/components/admin/ui";
import { StatusBadge } from "@/components/order/order-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dateTime, naira, shortDate } from "@/lib/format";

export const metadata = { title: "Orders" };


export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string }> }) {
  const staff = await getStaff();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const tab = q && !sp.tab ? "all" : (sp.tab ?? "to-pack");
  const [{ rows, total, tab: active }, counts] = await Promise.all([listOrders({ tab, q, page }), orderTabCounts()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const all = { tab: active, q, page: 1, ...p };
    if (all.tab) u.set("tab", String(all.tab));
    if (all.q) u.set("q", String(all.q));
    if (Number(all.page) > 1) u.set("page", String(all.page));
    return `/admin/orders?${u}`;
  };
  const printable = ["to-pack"].includes(active) && rows.length > 0;

  return (
    <>
      <AdminHeader
        eyebrow="Sell"
        title="Orders"
        actions={<>
          {printable && <Button asChild variant="secondary" size="sm"><Link href={`/admin/orders/pick-list?ids=${rows.map((r) => r.id).join(",")}`} target="_blank">Print pick lists ({rows.length})</Link></Button>}
          {staff.role !== "fulfilment" && <Button asChild variant="primary" size="sm"><Link href="/admin/orders/new">New order</Link></Button>}
        </>}
      />

      <form action="/admin/orders" className="mb-6 flex max-w-xl gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search orders</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Order number, name, email or phone" className="h-11" />
        <Button size="sm" variant="primary">Search</Button>
      </form>

      <Tabs
        active={active}
        items={ORDER_TABS.map((t) => ({ key: t.key, label: t.label, href: href({ tab: t.key }), count: counts[t.key] }))}
      />

      <Table head={["Order", "Customer", "Items", "Total", "Delivery", "Placed", "Status"]} empty={q ? `No orders match “${q}”.` : "No orders here."}>
        {rows.map((o) => (
          <tr key={o.id} className="hover:bg-panel">
            <td>
              <Link href={`/admin/orders/${o.number}`} className="font-medium underline-offset-4 hover:underline">{o.number}</Link>
              {o.gift && <span className="ml-2 text-meta font-normal text-caramel">Gift</span>}
            </td>
            <td>
              <p>{o.name}</p>
              <p className="text-meta font-normal text-soft">{o.phone ?? o.email}</p>
            </td>
            <td className="tabular-nums">{o.items}</td>
            <td className="font-semibold tabular-nums">{naira(o.total)}</td>
            <td>
              <p>{METHOD_LABEL[o.deliveryMethod] ?? o.deliveryMethod}</p>
              {o.deliveryDate && <p className="text-meta font-normal text-soft">{shortDate(o.deliveryDate)}{o.deliveryWindow ? `, ${o.deliveryWindow}` : ""}</p>}
            </td>
            <td className="whitespace-nowrap text-soft">{dateTime(o.placedAt)}</td>
            <td><StatusBadge status={o.status} /></td>
          </tr>
        ))}
      </Table>

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-body">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="underline underline-offset-4">Previous</Link> : <span />}
          <span className="text-soft tabular-nums">Page {page} of {pages} · {total} orders</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="underline underline-offset-4">Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
