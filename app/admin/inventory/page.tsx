import Link from "next/link";
import { getStaff } from "@/lib/admin/session";
import { INV_PAGE, listStock } from "@/lib/admin/data/inventory";
import { AdminHeader, Pill, Table, Tabs } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Inventory" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  await getStaff();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const filter = ["low", "sold_out"].includes(sp.filter ?? "") ? sp.filter! : "all";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, locations } = await listStock({ q, filter, page });
  const pages = Math.max(1, Math.ceil(total / INV_PAGE));
  const href = (p: Record<string, string | number>) => {
    const u = new URLSearchParams();
    const all = { q, filter, page: 1, ...p };
    for (const [k, v] of Object.entries(all)) if (v && v !== "all" && !(k === "page" && Number(v) === 1)) u.set(k, String(v));
    return `/admin/inventory?${u}`;
  };

  return (
    <>
      <AdminHeader eyebrow="Catalogue" title="Inventory">Stock moves only through recorded movements: receive, count, write off or transfer from a size&rsquo;s page.</AdminHeader>
      <form action="/admin/inventory" className="mb-6 flex max-w-xl gap-2" role="search">
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <label htmlFor="q" className="sr-only">Search stock</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Product, brand or SKU" className="h-11" />
        <Button size="sm">Search</Button>
      </form>
      <Tabs active={filter} items={[["all", "All"], ["low", "Below reorder point"], ["sold_out", "Sold out"]].map(([k, l]) => ({ key: k, label: l, href: href({ filter: k }) }))} />
      <Table head={["Size", ...locations.map((l) => l.name), "Held for orders", "Free to sell", "Reorder at", <span key="s" className="sr-only">Stock status</span>]} empty="Nothing matches.">
        {rows.map((r) => (
          <tr key={r.id} className="hover:bg-panel">
            <td>
              <Link href={`/admin/inventory/${r.id}`} className="underline-offset-4 hover:underline">{r.name}</Link>
              <p className="text-meta font-normal text-soft">{r.sku}</p>
            </td>
            {locations.map((l) => <td key={l.id} className="tabular-nums">{r.at[l.id] ?? 0}</td>)}
            <td className="text-soft tabular-nums">{r.reserved || "—"}</td>
            <td className="font-semibold tabular-nums">{r.available}</td>
            <td className="text-soft tabular-nums">{r.reorder}</td>
            <td>{r.status === "sold_out" ? <Pill tone="bad">Sold out</Pill> : r.status === "low_stock" ? <Pill tone="warn">Low</Pill> : null}</td>
          </tr>
        ))}
      </Table>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-body">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="underline underline-offset-4">Previous</Link> : <span />}
          <span className="text-soft tabular-nums">Page {page} of {pages} · {total} sizes</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="underline underline-offset-4">Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
