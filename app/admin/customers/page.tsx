import Link from "next/link";
import { requirePageRole } from "@/lib/admin/session";
import { CUSTOMER_PAGE, listCustomers } from "@/lib/admin/data/extras";
import { AdminHeader, Table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { naira, shortDate } from "@/lib/format";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listCustomers({ q, page });
  const pages = Math.max(1, Math.ceil(total / CUSTOMER_PAGE));
  const href = (p: number) => `/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;
  return (
    <>
      <AdminHeader eyebrow="Sell" title="Customers">People with an account. Guest orders show on the order itself; they join an account when that email signs in.</AdminHeader>
      <form action="/admin/customers" className="mb-6 flex max-w-xl gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search customers</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Name, email, phone or customer number" className="h-11" />
        <Button size="sm">Search</Button>
      </form>
      <Table head={["Customer", "Phone", "Orders", "Spent", "Last order", "Joined"]} empty="No one matches.">
        {rows.map((c) => (
          <tr key={c.id} className="hover:bg-panel">
            <td>
              <Link href={`/admin/customers/${c.id}`} className="underline-offset-4 hover:underline">{c.name}</Link>
              <p className="text-meta font-normal text-soft">{c.email}{c.customer_number ? ` · ${c.customer_number}` : ""}</p>
            </td>
            <td className="whitespace-nowrap text-soft">{c.phone ?? "—"}</td>
            <td className="tabular-nums">{c.n}</td>
            <td className="font-semibold tabular-nums">{c.spent ? naira(c.spent) : "—"}</td>
            <td className="text-soft">{c.last ? shortDate(c.last) : "—"}</td>
            <td className="text-soft">{shortDate(c.created_at)}</td>
          </tr>
        ))}
      </Table>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-body">
          {page > 1 ? <Link href={href(page - 1)} className="underline underline-offset-4">Previous</Link> : <span />}
          <span className="text-soft tabular-nums">Page {page} of {pages} · {total} customers</span>
          {page < pages ? <Link href={href(page + 1)} className="underline underline-offset-4">Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
