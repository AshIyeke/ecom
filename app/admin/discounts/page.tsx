import Link from "next/link";
import { requirePageRole } from "@/lib/admin/session";
import { CODE_TYPE_LABEL, listDiscounts } from "@/lib/admin/data/extras";
import { AdminHeader, Panel, Pill, Table, Tabs } from "@/components/admin/ui";
import { DiscountForm } from "@/components/admin/extras-forms";
import { naira, shortDate } from "@/lib/format";

export const metadata = { title: "Discounts" };

export default async function Discounts({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const kind = (await searchParams).kind === "credit" ? "credit" : "codes";
  const codes = await listDiscounts(kind);
  const now = new Date().toISOString();
  return (
    <>
      <AdminHeader eyebrow="Sell" title="Discounts">Codes shoppers type at checkout. Store and discovery credits are made by refunds and discovery sets; they show under Credits.</AdminHeader>
      <Tabs active={kind} items={[{ key: "codes", label: "Codes", href: "/admin/discounts" }, { key: "credit", label: "Credits", href: "/admin/discounts?kind=credit" }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_420px]">
        <Table head={["Code", "What it does", "Used", "Runs", <span key="s" className="sr-only">Status</span>]} empty="No codes yet.">
          {codes.map((c) => {
            const over = (c.ends_at && c.ends_at < now) || (c.max_uses != null && c.uses >= c.max_uses);
            return (
              <tr key={c.id} className="hover:bg-panel">
                <td>
                  <Link href={`/admin/discounts/${c.id}`} className="font-medium tracking-[1px] underline-offset-4 hover:underline">{c.code}</Link>
                  {c.note && <p className="text-meta font-normal text-soft">{c.note}</p>}
                  {kind === "credit" && c.email && <p className="text-meta font-normal text-soft">{c.email}</p>}
                </td>
                <td>{c.type === "percent" ? `${c.value}% off` : c.type === "free_delivery" ? "Free delivery" : `${naira(c.value)} ${CODE_TYPE_LABEL[c.type] === "₦ off" ? "off" : CODE_TYPE_LABEL[c.type].toLowerCase()}`}{c.min_order_ngn ? <span className="text-soft"> over {naira(c.min_order_ngn)}</span> : null}</td>
                <td className="tabular-nums">{c.uses}{c.max_uses != null && <span className="text-soft"> / {c.max_uses}</span>}</td>
                <td className="whitespace-nowrap text-soft">{c.starts_at || c.ends_at ? `${c.starts_at ? shortDate(c.starts_at) : "now"} – ${c.ends_at ? shortDate(c.ends_at) : "open"}` : "Always"}</td>
                <td>{!c.active ? <Pill>Off</Pill> : over ? <Pill tone="warn">Ended</Pill> : <Pill tone="good">On</Pill>}</td>
              </tr>
            );
          })}
        </Table>
        {kind === "codes" && <Panel title="New code"><DiscountForm /></Panel>}
      </div>
    </>
  );
}
