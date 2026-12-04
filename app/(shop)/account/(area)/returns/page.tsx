import type { Metadata } from "next";
import Link from "next/link";
import { getMyReturns } from "@/lib/data/returns";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { RETURN_OPEN, returnCardText, returnItemsText } from "@/components/returns/return-parts";
import { ProductPhoto } from "@/components/product/product-photo";
import { naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your returns", robots: { index: false } };

const linkCaps = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft";

/** Your returns (Figma 609:5979 / 609:6152): peach card while open, then the rest. */
export default async function ReturnsPage() {
  const [returns, settings, catalogue] = await Promise.all([getMyReturns(), getSettings(), getCatalogue()]);
  const address = settings.atelier?.address;
  const since = returns.at(-1)?.requestedAt;

  return (
    <div className="flex flex-col gap-8 lg:gap-10">
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase max-lg:hidden">My account · Returns</p>
        <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[48px]">Your returns</h1>
        <p className="max-w-[664px] text-[14px] text-soft lg:text-[15px]">
          {returns.length > 0 && since
            ? `${returns.length} return${returns.length === 1 ? "" : "s"} since ${new Date(since).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Africa/Lagos" })}. `
            : ""}
          Sealed bottles can come back within {settings.returns.window_days} days of delivery; anything damaged or leaking, tell us within {settings.returns.damage_report_hours} hours.
        </p>
      </div>

      {returns.length === 0 ? (
        <div className="flex flex-col gap-2 bg-panel p-6 lg:p-8">
          <p className="text-[16px]">No returns.</p>
          <p className="text-[14px] text-soft">To send something back, open the order and choose Start a return.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {returns.map((r) => {
            const open = RETURN_OPEN.includes(r.status);
            const [title, note] = returnCardText(r);
            const img = catalogue.find((p) => p.slug === r.lines[0]?.productSlug)?.image?.url;
            const value = r.refund ?? r.lines.reduce((n, l) => n + l.value, 0);
            const directions = open && r.status === "approved" && r.method === "atelier" && address;
            return (
              <li key={r.number} className={cn("flex gap-4 p-4 lg:items-center lg:gap-8 lg:p-7", open ? "bg-peach" : "border border-line")}>
                <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)] lg:h-27.5 lg:w-22">
                  {img && <ProductPhoto src={img} alt="" fill sizes="88px" className={img.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-8">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:gap-2">
                    <p className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
                      <span className="text-[13px] font-medium tracking-[0.03em] uppercase lg:text-[14px]">{r.number}</span>
                      <span className="text-[12px] text-soft lg:text-[13px]">Requested {shortDate(r.requestedAt)}</span>
                    </p>
                    <p className="text-[20px] font-light uppercase lg:text-[22px]">{title}</p>
                    <p className="text-[14px]">{note}</p>
                    <p className="text-[13px] text-soft lg:text-[14px] lg:text-ink">{returnItemsText(r)}, from order {r.orderNumber}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:flex-col lg:items-end lg:gap-3.5">
                    <p className="tabular text-[16px] lg:text-[18px]">{naira(value)}</p>
                    <Link href={`/account/returns/${r.number}`} className={cn("flex h-11 items-center justify-center px-5 text-[12px] font-medium tracking-[0.08em] uppercase", open ? "bg-ink text-on-ink hover:bg-[#33332f]" : "border border-ink hover:bg-panel")}>
                      View return
                    </Link>
                    {directions && (
                      <a href={`https://maps.google.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className={linkCaps}>
                        Get directions
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="flex flex-wrap items-baseline gap-2 text-[14px]">
        Want to send something else back?
        <Link href="/account/orders?show=delivered" className={linkCaps}>Start from your orders</Link>
      </p>
    </div>
  );
}
