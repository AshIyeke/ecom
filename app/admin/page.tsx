import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/admin/session";
import { HOME_FOR } from "@/lib/admin/nav";
import { getOverview } from "@/lib/admin/data/overview";
import { AdminHeader, Kpi, Panel, Tabs, Empty } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { naira } from "@/lib/format";

export const metadata = { title: { absolute: "Overview · Admin · Oud & Origin" } };

const RANGES = [7, 14, 30, 90];

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const staff = await getStaff();
  if (staff.role === "fulfilment") redirect(HOME_FOR.fulfilment);
  const days = RANGES.includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 14;
  const o = await getOverview(days);
  const rangeTotal = o.daily.reduce((s, d) => s + d.total, 0);
  const rangeOrders = o.daily.reduce((s, d) => s + d.orders, 0);

  return (
    <>
      <AdminHeader eyebrow="Overview" title="Today" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Sales today" value={naira(o.today.sales)} note={`${o.today.orders} paid ${o.today.orders === 1 ? "order" : "orders"}`} />
        <Kpi label="To pack" value={o.toPack} note={o.toSend ? `${o.toSend} packed, waiting to go` : "Paid, not packed"} href="/admin/orders?tab=to-pack" alert={o.toPack > 0} />
        <Kpi label="Awaiting payment" value={o.awaiting} note="Transfers and open checkouts" href="/admin/orders?tab=awaiting" />
        <Kpi label="Low stock" value={o.lowStock.length} note="At or under the low-stock line" href="/admin/inventory?filter=low" alert={o.lowStock.length > 0} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Open returns" value={o.openReturns} href="/admin/returns" />
        <Kpi label="Reviews to approve" value={o.pendingReviews} href="/admin/reviews" />
        <Kpi label={`Sales, last ${days} days`} value={naira(rangeTotal)} note={`${rangeOrders} orders · average ${naira(rangeOrders ? Math.round(rangeTotal / rangeOrders) : 0)}`} />
        <Kpi label={`Scent quiz, last ${days} days`} value={o.finder.results} note="Quizzes finished" />
      </div>

      <div className="mt-10">
        <Tabs active={String(days)} items={RANGES.map((r) => ({ key: String(r), label: `${r} days`, href: `/admin?days=${r}` }))} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <Panel title="Paid sales per day">
          <RevenueChart days={o.daily} />
        </Panel>
        <Panel title="Top products" action={<span className="text-meta font-normal text-soft">by units</span>}>
          {o.top.length ? (
            <ol className="flex flex-col gap-3">
              {o.top.map((t, i) => (
                <li key={t.name} className="flex items-baseline gap-3 text-body">
                  <span className="w-5 text-meta font-normal text-soft tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  <span className="text-meta font-normal text-soft tabular-nums">{t.qty}</span>
                  <span className="w-24 text-right font-semibold tabular-nums">{naira(t.revenue)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>No paid orders in this range.</Empty>
          )}
        </Panel>
      </div>

      <Panel title="Running low" className="mt-6" action={<Link href="/admin/inventory?filter=low" className="text-meta underline underline-offset-4">Inventory</Link>}>
        {o.lowStock.length ? (
          <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">
            {o.lowStock.slice(0, 12).map((v) => (
              <li key={v.variantId} className="flex items-baseline justify-between gap-4 text-body">
                <span className="min-w-0 truncate">{v.name}</span>
                <span className={`tabular-nums ${v.available <= 0 ? "text-berry" : "text-soft"}`}>{v.available <= 0 ? "Sold out" : `${v.available} left`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Everything is above the low-stock line.</Empty>
        )}
      </Panel>
    </>
  );
}
