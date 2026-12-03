import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser } from "@/lib/data/account";
import { getOrderForViewer } from "@/lib/data/orders";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { allowedKinds, returnableLines, returnWindow } from "@/lib/domain/returns";
import { dateTime, shortDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ReturnForm } from "./return-form";

export const metadata: Metadata = { title: "Start a return", robots: { index: false } };

export default async function NewReturnPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: number } = await searchParams;
  const user = await getAccountUser("/account/returns/new");
  const settings = await getSettings();
  const rules = settings.returns;

  if (!number) {
    // Pick an order: delivered ones still inside a window.
    const supabase = await createClient();
    const { data } = await supabase
      .from("orders")
      .select("number, status, delivered_at, order_lines ( name, parent_line_id, is_free_sample )")
      .eq("user_id", user.id)
      .eq("status", "delivered")
      .order("delivered_at", { ascending: false })
      .limit(20);
    const open = (data ?? []).filter((o) => returnWindow({ status: o.status, deliveredAt: o.delivered_at }, rules).canReturn);
    return (
      <>
        <h1 className="text-h2">Start a return</h1>
        <p className="mt-3 max-w-xl text-body text-soft">Choose the order. Sealed bottles can come back within {rules.window_days} days of delivery.</p>
        {open.length === 0 ? (
          <div className="mt-8 border border-line p-8">
            <p className="text-body-lg">No orders can be returned right now.</p>
            <p className="mt-2 text-body text-soft">Something wrong with an older order? <Link href="/contact" className="text-ink underline underline-offset-2">Contact us</Link> and we&rsquo;ll help.</p>
          </div>
        ) : (
          <ul className="mt-8 flex flex-col gap-3">
            {open.map((o) => {
              const w = returnWindow({ status: o.status, deliveredAt: o.delivered_at }, rules);
              const names = (o.order_lines ?? []).filter((l) => !l.parent_line_id && !l.is_free_sample).map((l) => l.name);
              return (
                <li key={o.number}>
                  <Link href={`/account/returns/new?order=${o.number}`} className="flex flex-col gap-1 border border-line p-5 transition-colors hover:border-ink">
                    <span className="text-body font-medium">{o.number}</span>
                    <span className="text-meta font-normal text-soft">{names.join(", ")}</span>
                    {w.changeOfMindUntil && <span className="text-meta font-normal text-soft">Return by {shortDate(w.changeOfMindUntil.toISOString())}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  }

  // Only the shopper's own orders (staff open returns from admin instead).
  const supabase = await createClient();
  const { data: own } = await supabase.from("orders").select("id").eq("number", number.toUpperCase()).eq("user_id", user.id).maybeSingle();
  const order = own ? await getOrderForViewer(number) : null;
  if (!order) notFound();
  const w = returnWindow(order, rules);
  const lines = returnableLines(order.lines);

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-meta font-normal text-soft">
        <Link href={`/account/orders/${order.number}`} className="hover:text-ink">{order.number}</Link> <span aria-hidden>/</span> <span className="text-ink">Return</span>
      </nav>
      <h1 className="text-h2 mt-4">Start a return</h1>
      {!w.canReturn || lines.length === 0 ? (
        <div className="mt-8 border-l-2 border-berry bg-panel p-5">
          <p className="text-body">{w.reason ?? "Nothing on this order can be returned."}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild size="sm" variant="secondary"><Link href={`/account/orders/${order.number}`}>Back to the order</Link></Button>
            <Button asChild size="sm" variant="secondary"><Link href={`/contact?order=${order.number}`}>Contact us</Link></Button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-3 max-w-xl text-body text-soft">
            {w.changeOfMindOpen && w.changeOfMindUntil ? <>Sealed bottles can come back until {dateTime(w.changeOfMindUntil.toISOString())}. </> : null}
            {w.faultOpen && w.faultUntil ? <>If something&rsquo;s wrong with it, tell us by {dateTime(w.faultUntil.toISOString())}.</> : null}
          </p>
          <ReturnForm
            orderNumber={order.number}
            lines={lines.map((l) => ({ id: l.id, name: l.name, sizeMl: l.sizeMl, qty: l.qty, lineTotal: l.lineTotal, parentId: null, isFreeSample: false }))}
            kinds={allowedKinds(w)}
            methods={rules.methods}
            atelierAddress={settings.atelier?.address ?? ""}
            dropOffDays={rules.drop_off_days}
          />
        </>
      )}
    </>
  );
}
