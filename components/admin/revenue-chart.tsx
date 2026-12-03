import { naira } from "@/lib/format";

/** One series (paid sales per day): no legend; the panel title names it. Hover shows the day's figures. */
export function RevenueChart({ days }: { days: { day: string; total: number; orders: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const total = days.reduce((s, d) => s + d.total, 0);
  return (
    <figure>
      <div className="relative flex h-48 items-end gap-[2px] border-b border-line" aria-hidden>
        {[0.5, 1].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${f * 100}%` }} />
        ))}
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div className="w-full bg-ink transition-colors group-hover:bg-caramel" style={{ height: `${(d.total / max) * 100}%`, minHeight: d.total ? 2 : 0 }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 bg-ink px-3 py-2 text-meta font-normal whitespace-nowrap text-on-ink group-hover:block">
              <p>{fmtDay(d.day)}</p>
              <p className="font-semibold tabular-nums">{naira(d.total)}</p>
              <p className="text-on-ink-soft">{d.orders} {d.orders === 1 ? "order" : "orders"}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-meta font-normal text-soft" aria-hidden>
        <span>{fmtDay(days[0].day)}</span>
        <span>Top bar {naira(max)}</span>
        <span>{fmtDay(days[days.length - 1].day)}</span>
      </div>
      <figcaption className="sr-only">Paid sales per day, {naira(total)} in all.</figcaption>
      <table className="sr-only">
        <thead><tr><th>Day</th><th>Sales</th><th>Orders</th></tr></thead>
        <tbody>{days.map((d) => <tr key={d.day}><td>{fmtDay(d.day)}</td><td>{naira(d.total)}</td><td>{d.orders}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
