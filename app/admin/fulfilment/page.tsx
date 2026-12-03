import Link from "next/link";
import { getStaff } from "@/lib/admin/session";
import { METHOD_LABEL } from "@/lib/admin/nav";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data/settings";
import { staffMoves, type OrderStatus } from "@/lib/domain/order-status";
import { AdminHeader, Empty, Panel, Pill } from "@/components/admin/ui";
import { OrderMoves } from "@/components/admin/order-actions";
import { Button } from "@/components/ui/button";
import { lagosDayKey } from "@/lib/admin/data/overview";
import { timeOnly } from "@/lib/format";

export const metadata = { title: "Fulfilment" };

const METHOD_ORDER = ["same-day", "pickup", "next-day", "nationwide", "worldwide"];

type Row = { id: string; number: string; status: OrderStatus; first_name: string | null; delivery_method: string; delivery_date: string | null; delivery_window: string | null; placed_at: string; paid_at: string | null; pick_list_printed_at: string | null; gift: unknown; order_lines: { qty: number; is_free_sample: boolean }[] };

/** Today's work for the packing table: what to pack (by delivery method, soonest first), what to hand over, what is out. */
export default async function Fulfilment() {
  await getStaff();
  const settings = await getSettings();
  const { data } = await supabaseAdmin
    .from("orders")
    .select("id, number, status, first_name, delivery_method, delivery_date, delivery_window, placed_at, paid_at, pick_list_printed_at, gift, order_lines(qty, is_free_sample)")
    .in("status", ["paid", "packed", "with_rider", "ready_to_collect"])
    .order("paid_at", { ascending: true });
  const rows = (data ?? []) as Row[];
  const today = lagosDayKey(new Date().toISOString());
  const due = (r: Row) => (r.delivery_date ? (r.delivery_date < today ? "late" : r.delivery_date === today ? "today" : "later") : "today");

  const toPack = rows.filter((r) => r.status === "paid");
  const toSend = rows.filter((r) => r.status === "packed");
  const out = rows.filter((r) => r.status === "with_rider" || r.status === "ready_to_collect");
  const groups = METHOD_ORDER.map((m) => ({ m, list: toPack.filter((r) => r.delivery_method === m) })).filter((g) => g.list.length);
  const unprinted = toPack.filter((r) => !r.pick_list_printed_at);

  const Item = ({ r }: { r: Row }) => {
    const items = r.order_lines.filter((l) => !l.is_free_sample).reduce((s, l) => s + l.qty, 0);
    const d = due(r);
    return (
      <li className="flex flex-col gap-3 border-t border-line py-4 first:border-0 first:pt-0 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-body">
            <Link href={`/admin/orders/${r.number}`} className="font-medium underline-offset-4 hover:underline">{r.number}</Link>
            <span className="text-soft"> · {r.first_name ?? "Guest"} · {items} {items === 1 ? "item" : "items"}</span>
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            {d === "late" && <Pill tone="bad">Late</Pill>}
            {d === "today" && r.status !== "with_rider" && <Pill tone="warn">Today{r.delivery_window ? `, ${r.delivery_window}` : ""}</Pill>}
            {d === "later" && <Pill>{r.delivery_date}</Pill>}
            {(r.gift as { wrap?: boolean } | null)?.wrap && <Pill tone="ink">Gift wrap</Pill>}
            {r.status === "paid" && !r.pick_list_printed_at && <Pill>Pick list not printed</Pill>}
            {r.paid_at && <span className="text-meta font-normal text-soft">paid {timeOnly(r.paid_at)}</span>}
          </div>
        </div>
        <OrderMoves orderId={r.id} moves={staffMoves(r.status, r.delivery_method).filter((m) => m.tone === "primary")} canCancel={false} wasPaid={false} />
      </li>
    );
  };

  return (
    <>
      <AdminHeader
        eyebrow="Fulfilment"
        title="Packing table"
        actions={unprinted.length > 0 && (
          <Button asChild size="sm" variant="secondary"><Link href={`/admin/orders/pick-list?ids=${unprinted.map((r) => r.id).join(",")}`} target="_blank">Print {unprinted.length} new pick {unprinted.length === 1 ? "list" : "lists"}</Link></Button>
        )}
      >
        Same-day cut-off {settings.delivery.same_day_cutoff}. Hand to a rider only after the rider&rsquo;s name and phone are on the order.
      </AdminHeader>

      <div className="flex flex-col gap-6">
        <Panel title={`To pack · ${toPack.length}`}>
          {groups.length ? groups.map((g) => (
            <div key={g.m} className="mb-6 last:mb-0">
              <h3 className="mb-3 text-meta text-soft">{METHOD_LABEL[g.m] ?? g.m}</h3>
              <ul>{g.list.map((r) => <Item key={r.id} r={r} />)}</ul>
            </div>
          )) : <Empty>Nothing waiting to be packed.</Empty>}
        </Panel>
        <Panel title={`Packed, waiting to go · ${toSend.length}`}>
          {toSend.length ? <ul>{toSend.map((r) => <Item key={r.id} r={r} />)}</ul> : <Empty>Nothing packed and waiting.</Empty>}
        </Panel>
        <Panel title={`Out now · ${out.length}`}>
          {out.length ? <ul>{out.map((r) => <Item key={r.id} r={r} />)}</ul> : <Empty>Nothing out with riders or waiting for collection.</Empty>}
        </Panel>
      </div>
    </>
  );
}
