import { getStaff } from "@/lib/admin/session";
import { METHOD_LABEL } from "@/lib/admin/nav";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PrintButton } from "@/components/admin/print-button";
import { dateTime, sizeLabel } from "@/lib/format";

export const metadata = { title: "Pick lists" };


/** One sheet per order: what to pick (with SKU and batch), gift instructions, free samples. Prints one order per page. */
export default async function PickList({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const staff = await getStaff();
  const ids = ((await searchParams).ids ?? "").split(",").filter((i) => /^[0-9a-f-]{36}$/.test(i)).slice(0, 100);
  const { data: orders } = ids.length
    ? await supabaseAdmin
        .from("orders")
        .select("id, number, first_name, last_name, phone, placed_at, delivery_method, delivery_date, delivery_window, address, gift, free_samples, customer_note, order_lines(id, parent_line_id, name, size_ml, qty, sku, is_free_sample, batches(code))")
        .in("id", ids)
        .order("placed_at")
    : { data: [] };

  if (orders?.length) {
    await supabaseAdmin.from("orders").update({ pick_list_printed_at: new Date().toISOString() }).in("id", ids).is("pick_list_printed_at", null);
    await supabaseAdmin.from("audit_log").insert({ actor_id: staff.id, actor_role: staff.role, action: "order.pick_list", entity: "order", entity_id: null, diff: { numbers: orders.map((o) => o.number) } });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <p className="text-body text-soft">{orders?.length ?? 0} pick {orders?.length === 1 ? "list" : "lists"}</p>
        <PrintButton />
      </div>
      {(orders ?? []).map((o) => {
        const gift = (o.gift ?? {}) as { wrap?: boolean; message?: string; hide_prices?: boolean };
        const addr = (o.address ?? {}) as { street?: string; area?: string; state?: string; landmark?: string };
        const lines = o.order_lines ?? [];
        const top = lines.filter((l) => !l.parent_line_id);
        return (
          <article key={o.id} className="mb-10 border border-ink p-6 break-after-page print:mb-0 print:border-0">
            <header className="flex items-start justify-between gap-6 border-b border-ink pb-4">
              <div>
                <p className="text-[28px] font-light">{o.number}</p>
                <p className="text-body">{[[o.first_name, o.last_name].filter(Boolean).join(" "), o.phone].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="text-right text-body">
                <p className="font-medium">{METHOD_LABEL[o.delivery_method] ?? o.delivery_method}</p>
                {o.delivery_date && <p>{o.delivery_date}{o.delivery_window ? `, ${o.delivery_window}` : ""}</p>}
                <p className="text-meta font-normal text-soft">Placed {dateTime(o.placed_at)}</p>
              </div>
            </header>
            <table className="mt-4 w-full text-body">
              <thead><tr className="text-left text-meta font-normal text-soft"><th className="w-8 py-2">✓</th><th>Item</th><th>SKU</th><th>Batch</th><th className="text-right">Qty</th></tr></thead>
              <tbody>
                {top.flatMap((l) => [l, ...lines.filter((k) => k.parent_line_id === l.id)]).map((l) => (
                  <tr key={l.id} className="border-t border-line">
                    <td className="py-2"><span className="inline-block size-4 border border-ink" aria-hidden /></td>
                    <td className={l.parent_line_id ? "pl-4" : ""}>{l.name}{l.size_ml ? `, ${sizeLabel(l.size_ml)}` : ""}{l.is_free_sample && !/free sample/i.test(l.name) ? " (free sample)" : ""}</td>
                    <td className="text-meta">{l.sku}</td>
                    <td className="text-meta">{(l.batches as unknown as { code: string } | null)?.code ?? "—"}</td>
                    <td className="text-right font-semibold tabular-nums">{l.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(gift.wrap || gift.message || gift.hide_prices) && (
              <section className="mt-5 border border-ink p-4">
                <p className="text-eyebrow !text-ink">Gift</p>
                <p className="mt-1 text-body">{[gift.wrap && "Gift wrap", gift.hide_prices && "NO PRICES in the box"].filter(Boolean).join(" · ")}</p>
                {gift.message && <p className="mt-2 text-body whitespace-pre-line">Card: “{gift.message}”</p>}
              </section>
            )}
            {o.customer_note && <p className="mt-4 text-body">Note from the shopper: “{o.customer_note}”</p>}
            {o.delivery_method !== "pickup" && addr.street && (
              <p className="mt-4 text-body">{addr.street}, {[addr.area, addr.state].filter(Boolean).join(", ")}{addr.landmark ? ` (landmark: ${addr.landmark})` : ""}</p>
            )}
            <p className="mt-6 text-meta font-normal text-soft">Packed by ____________  ·  Photo of sealed box taken ☐</p>
          </article>
        );
      })}
      {!orders?.length && <p className="text-body text-soft">No orders chosen.</p>}
    </div>
  );
}
