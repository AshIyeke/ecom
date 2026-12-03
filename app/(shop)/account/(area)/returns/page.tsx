import type { Metadata } from "next";
import Link from "next/link";
import { getMyReturns } from "@/lib/data/returns";
import { getSettings } from "@/lib/data/settings";
import { ReturnBadge } from "@/components/returns/return-parts";
import { Button } from "@/components/ui/button";
import { naira, shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Your returns", robots: { index: false } };

export default async function ReturnsPage() {
  const [returns, settings] = await Promise.all([getMyReturns(), getSettings()]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-h2">Returns</h1>
        <Button asChild size="sm" variant="secondary"><Link href="/account/returns/new">Start a return</Link></Button>
      </div>
      <p className="mt-3 max-w-xl text-body text-soft">
        Sealed bottles can come back within {settings.returns.window_days} days of delivery. If something arrived damaged or leaking, tell us within {settings.returns.damage_report_hours} hours.{" "}
        <Link href="/returns" className="text-ink underline underline-offset-2">How returns work</Link>
      </p>
      {returns.length === 0 ? (
        <div className="mt-8 border border-line p-8">
          <p className="text-body-lg">No returns.</p>
          <p className="mt-2 text-body text-soft">To send something back, open the order and choose Start a return.</p>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {returns.map((r) => (
            <li key={r.number}>
              <Link href={`/account/returns/${r.number}`} className="flex flex-col gap-3 border border-line p-5 transition-colors hover:border-ink sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-body font-medium">{r.number} <span className="font-normal text-soft">· order {r.orderNumber}</span></p>
                  <p className="mt-1 text-meta font-normal text-soft">
                    {r.lines.map((l) => `${l.qty > 1 ? `${l.qty} × ` : ""}${l.name}`).join(", ")} · requested {shortDate(r.requestedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  {r.refund != null && <span className="tabular text-body font-semibold">{naira(r.refund)}</span>}
                  <ReturnBadge status={r.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
