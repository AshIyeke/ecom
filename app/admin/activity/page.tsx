import Link from "next/link";
import { requirePageRole } from "@/lib/admin/session";
import { ACTIVITY_PAGE, AUDIT_ENTITIES, existingEntities, listActivity } from "@/lib/admin/data/shop";
import { AdminHeader, Table, Tabs } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Activity log" };

const LINK: Record<string, (id: string) => string | null> = {
  order: (id) => `/admin/orders/${id}`,
  return: (id) => `/admin/returns/${id}`,
  product: (id) => (/^[0-9a-f-]{36}$/.test(id) ? `/admin/products/${id}` : null),
  customer: (id) => `/admin/customers/${id}`,
  settings: (id) => (id === "message_templates" ? "/admin/settings#emails" : `/admin/settings#${id}`),
};

function summary(diff: unknown): string {
  if (!diff || typeof diff !== "object") return "";
  return Object.entries(diff as Record<string, unknown>)
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${Array.isArray(v) && v.length === 2 ? `${JSON.stringify(v[0])} → ${JSON.stringify(v[1])}` : typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ")
    .slice(0, 220);
}

export default async function Activity({ searchParams }: { searchParams: Promise<{ entity?: string; actor?: string; page?: string }> }) {
  await requirePageRole(["owner"]);
  const sp = await searchParams;
  const entity = AUDIT_ENTITIES.includes(sp.entity ?? "") ? sp.entity! : "";
  const actor = /^[0-9a-f-]{36}$/.test(sp.actor ?? "") ? sp.actor! : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listActivity({ entity, actor, page });
  const pages = Math.max(1, Math.ceil(total / ACTIVITY_PAGE));
  const exists = await existingEntities(rows);
  const href = (p: Record<string, string | number>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ entity, actor, page: 1, ...p })) if (v && !(k === "page" && Number(v) === 1)) u.set(k, String(v));
    return `/admin/activity?${u}`;
  };
  return (
    <>
      <AdminHeader eyebrow="Shop" title="Activity log">Every change staff make, newest first.{actor && <> Showing one person. <Link href={href({ actor: "" })} className="underline underline-offset-4">Show everyone</Link></>}</AdminHeader>
      <Tabs active={entity || "all"} items={[{ key: "all", label: "All", href: href({ entity: "" }) }, ...AUDIT_ENTITIES.map((e) => ({ key: e, label: e[0].toUpperCase() + e.slice(1), href: href({ entity: e }) }))]} />
      <Table head={["When", "Who", "What", "Detail"]} empty="Nothing logged yet.">
        {rows.map((r) => {
          const gone = ["order", "return", "product", "customer"].includes(r.entity) && !exists.has(`${r.entity}:${r.entity_id}`);
          const to = r.entity_id && !gone ? LINK[r.entity]?.(r.entity_id) : null;
          return (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-soft">{dateTime(r.created_at)}</td>
              <td>{r.actor_id ? <Link href={href({ actor: r.actor_id })} className="underline-offset-4 hover:underline">{r.who}</Link> : r.who}<p className="text-meta font-normal text-soft">{r.actor_role}</p></td>
              <td className="whitespace-nowrap">{r.action}{r.entity_id && <> · {to ? <Link href={to} className="underline underline-offset-4">{r.entity_id.length > 20 ? `${r.entity_id.slice(0, 8)}…` : r.entity_id}</Link> : <span className="text-soft">{r.entity_id.length > 20 ? `${r.entity_id.slice(0, 8)}…` : r.entity_id}</span>}</>}</td>
              <td className="max-w-md break-words text-meta font-normal text-soft">{summary(r.diff)}</td>
            </tr>
          );
        })}
      </Table>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-body">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="underline underline-offset-4">Newer</Link> : <span />}
          <span className="text-soft tabular-nums">Page {page} of {pages}</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="underline underline-offset-4">Older</Link> : <span />}
        </nav>
      )}
    </>
  );
}
