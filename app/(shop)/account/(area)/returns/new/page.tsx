import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser } from "@/lib/data/account";
import { getOrderForViewer } from "@/lib/data/orders";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { allowedKinds, returnableLines, returnWindow } from "@/lib/domain/returns";
import { getCatalogue } from "@/lib/data/catalogue";
import { rowsFor } from "@/components/order/order-summary-panel";
import { shortDate } from "@/lib/format";
import { ReturnForm, type ReturnLine } from "./return-form";

const eyebrow = "text-[11px] font-medium tracking-[0.05em] text-caramel uppercase";
const linkCaps = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft";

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
      <div className="flex flex-col gap-8 lg:gap-10">
        <Link href="/account/returns" className={`${linkCaps} self-start`}>← Returns</Link>
        <div className="flex flex-col gap-2.5">
          <p className={eyebrow}>Returns</p>
          <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[40px]">Start a return</h1>
          <p className="max-w-[640px] text-[14px] lg:text-[15px]">Choose the order. Sealed bottles can come back within {rules.window_days} days of delivery.</p>
        </div>
        {open.length === 0 ? (
          <div className="flex flex-col gap-2 bg-panel p-6 lg:p-8">
            <p className="text-[16px]">No orders can be returned right now.</p>
            <p className="text-[14px] text-soft">Something wrong with an older order? <Link href="/contact" className="text-ink underline underline-offset-2">Message us</Link> and we&rsquo;ll help.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {open.map((o) => {
              const w = returnWindow({ status: o.status, deliveredAt: o.delivered_at }, rules);
              const names = (o.order_lines ?? []).filter((l) => !l.parent_line_id && !l.is_free_sample).map((l) => l.name);
              return (
                <li key={o.number}>
                  <Link href={`/account/returns/new?order=${o.number}`} className="flex items-center justify-between gap-4 border border-ink p-5 transition-colors hover:bg-panel">
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[14px] font-medium tracking-[0.04em] uppercase">{o.number}</span>
                      <span className="text-[14px] text-soft">{names.join(", ")}</span>
                      {w.changeOfMindUntil && <span className="text-[13px] text-soft">Sealed bottles until {shortDate(w.changeOfMindUntil.toISOString())}</span>}
                    </span>
                    <span aria-hidden className="text-[18px]">→</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  // Only the shopper's own orders (staff open returns from admin instead).
  const supabase = await createClient();
  const { data: own } = await supabase.from("orders").select("id").eq("number", number.toUpperCase()).eq("user_id", user.id).maybeSingle();
  const order = own ? await getOrderForViewer(number) : null;
  if (!order) notFound();
  const w = returnWindow(order, rules);
  const catalogue = await getCatalogue();
  const lines: ReturnLine[] = returnableLines(order.lines).map((l) => {
    const row = rowsFor(l, catalogue, order.lines.filter((c) => c.parentId === l.id))[0];
    const p = row?.product;
    const set = /\(set[^)]*\)\s*$/i.test(l.name);
    const clean = l.name.replace(/\s*\(set[^)]*\)\s*$/i, "");
    const designer = !set && p && p.shelf !== "own" && clean.startsWith(p.brandName);
    const [head, ...tail] = clean.split(" | ");
    const bold = set ? "Layering set" : designer ? p.brandName : head;
    const rest = set ? ` | ${clean.replace(/ \+ /g, " and ")}` : designer ? ` ${clean.slice(p.brandName.length).trim()}` : tail.length ? ` | ${tail.join(" | ")}` : "";
    return {
      id: l.id,
      name: clean,
      bold,
      light: `${rest}${l.sizeMl && !set ? ` | ${l.sizeMl} ml` : ""}`,
      sizeMl: l.sizeMl,
      qty: l.qty,
      lineTotal: l.lineTotal,
      image: p?.image?.url ?? null,
      parentId: null,
      isFreeSample: false,
    };
  });
  const delivered = order.deliveredAt ? shortDate(order.deliveredAt) : null;

  return (
    <div className="flex flex-col gap-8 lg:gap-9">
      <Link href={`/account/orders/${order.number}`} className={`${linkCaps} self-start`}>← Order {order.number}</Link>
      <div className="flex flex-col gap-2.5">
        <p className={eyebrow}>
          Returns · <span className="max-lg:hidden">order {order.number}, </span>delivered {delivered ?? "—"}
        </p>
        <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[48px]">Start a return</h1>
        <p className="max-w-[640px] text-[14px] lg:text-[15px]">
          Tell us what is coming back and why. We reply within one working day.
          {w.canReturn && w.changeOfMindOpen && w.changeOfMindUntil ? <> Sealed bottles can come back until {shortDate(w.changeOfMindUntil.toISOString())}.</> : null}
          {w.canReturn && !w.changeOfMindOpen && w.faultOpen && w.faultUntil ? <> Tell us about anything that arrived wrong by {shortDate(w.faultUntil.toISOString())}.</> : null}
        </p>
      </div>
      {!w.canReturn || lines.length === 0 ? (
        <div className="flex flex-col gap-4 border-l-2 border-berry bg-panel p-6">
          <p className="text-[15px]">{w.reason ?? "Nothing on this order can be returned."}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/account/orders/${order.number}`} className="flex h-11 items-center border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-canvas">Back to the order</Link>
            <Link href={`/contact?order=${order.number}`} className="flex h-11 items-center border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-canvas">Message us</Link>
          </div>
        </div>
      ) : (
        <ReturnForm
          orderNumber={order.number}
          lines={lines}
          kinds={allowedKinds(w)}
          methods={rules.methods}
          atelierAddress={settings.atelier?.address ?? ""}
          dropOffDays={rules.drop_off_days}
          refundDays={rules.refund_working_days ?? 5}
          paidWith={order.paymentMethod}
        />
      )}
    </div>
  );
}
