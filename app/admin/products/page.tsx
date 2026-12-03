import Link from "next/link";
import { requirePageRole } from "@/lib/admin/session";
import { listProducts, PRODUCT_PAGE } from "@/lib/admin/data/products";
import { AdminHeader, Pill, Table, Tabs } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { naira } from "@/lib/format";

export const metadata = { title: "Products" };

const TYPE: Record<string, string> = { perfume: "Perfume", body_mist: "Body mist", hair_mist: "Hair mist", sample: "Sample", set: "Set", gift_box: "Gift box" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; shelf?: string; status?: string; stock?: string; page?: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const shelf = sp.shelf ?? "all";
  const status = sp.status ?? "all";
  const stock = sp.stock ?? "all";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listProducts({ q, shelf, status, stock, page });
  const pages = Math.max(1, Math.ceil(total / PRODUCT_PAGE));
  const href = (p: Record<string, string | number>) => {
    const u = new URLSearchParams();
    const all = { q, shelf, status, stock, page: 1, ...p };
    for (const [k, v] of Object.entries(all)) if (v && v !== "all" && !(k === "page" && Number(v) === 1)) u.set(k, String(v));
    return `/admin/products?${u}`;
  };

  return (
    <>
      <AdminHeader eyebrow="Catalogue" title="Products" actions={<Button asChild size="sm"><Link href="/admin/products/new">New product</Link></Button>}>
        {total} {total === 1 ? "product" : "products"}
      </AdminHeader>

      <form action="/admin/products" className="mb-6 flex max-w-xl gap-2" role="search">
        {shelf !== "all" && <input type="hidden" name="shelf" value={shelf} />}
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">Search products</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Name, brand or slug" className="h-11" />
        <Button size="sm">Search</Button>
      </form>

      <Tabs active={shelf} items={[["all", "Both shelves"], ["own", "Our perfumes"], ["designer", "Designer"]].map(([k, l]) => ({ key: k, label: l, href: href({ shelf: k }) }))} />
      <div className="-mt-3 mb-6 flex flex-wrap gap-x-6 gap-y-2 text-meta font-normal">
        <span className="text-soft">Status:</span>
        {[["all", "Any"], ["published", "Published"], ["draft", "Draft"], ["archived", "Archived"]].map(([k, l]) => (
          <Link key={k} href={href({ status: k })} aria-current={status === k ? "true" : undefined} className={status === k ? "text-ink underline underline-offset-4" : "text-soft hover:text-ink"}>{l}</Link>
        ))}
        <span className="ml-4 text-soft">Stock:</span>
        {[["all", "Any"], ["low", "Low"], ["sold_out", "Sold out"]].map(([k, l]) => (
          <Link key={k} href={href({ stock: k })} aria-current={stock === k ? "true" : undefined} className={stock === k ? "text-ink underline underline-offset-4" : "text-soft hover:text-ink"}>{l}</Link>
        ))}
      </div>

      <Table head={[<span key="p" className="sr-only">Photo</span>, "Product", "Type", "Sizes and stock", "From", "Status"]} empty="No products match.">
        {rows.map((p) => (
          <tr key={p.id} className="hover:bg-panel">
            <td className="w-14">
              {p.image ? (
                /* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail from brand CDNs */
                <img src={p.image} alt="" className="size-10 bg-panel object-contain" />
              ) : <span className="block size-10 bg-panel" aria-hidden />}
            </td>
            <td>
              <Link href={`/admin/products/${p.id}`} className="underline-offset-4 hover:underline"><span className="font-medium">{p.brand}</span> {p.name}</Link>
              <p className="text-meta font-normal text-soft">{p.shelf === "own" ? "Our perfume" : "Designer"} · {p.slug}</p>
            </td>
            <td className="whitespace-nowrap">{TYPE[p.type] ?? p.type}</td>
            <td>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-meta font-normal">
                {p.sizes.map((s) => (
                  <li key={s.id} className="whitespace-nowrap">
                    {s.size ? `${s.size} ml` : "One size"} <span className={s.available <= 0 ? "text-berry" : s.available <= 3 ? "text-caramel" : "text-soft"}>· {s.available <= 0 ? "sold out" : `${s.available} left`}</span>
                  </li>
                ))}
              </ul>
            </td>
            <td className="font-semibold whitespace-nowrap tabular-nums">{p.fromPrice ? naira(p.fromPrice) : "—"}</td>
            <td><Pill tone={p.status === "published" ? "good" : p.status === "draft" ? "warn" : "neutral"}>{p.status === "published" ? "Published" : p.status === "draft" ? "Draft" : "Archived"}</Pill></td>
          </tr>
        ))}
      </Table>

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-body">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="underline underline-offset-4">Previous</Link> : <span />}
          <span className="text-soft tabular-nums">Page {page} of {pages}</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="underline underline-offset-4">Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
