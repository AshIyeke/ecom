"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import { issueRefund, type RefundHow } from "@/lib/admin/refund";
import { processOutbox } from "@/lib/notify/send";
import type { AdminFormState } from "@/lib/actions/admin/orders";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function load(id: string) {
  const { data } = await supabaseAdmin.from("returns").select("id, number, status, order_id, refund_ngn, refund_to").eq("id", id).maybeSingle();
  return data;
}

function done(number: string) {
  after(() => processOutbox().catch((e) => console.error("outbox", e)));
  revalidatePath(`/admin/returns/${number}`);
  revalidatePath("/admin/returns");
}

/** Approve or decline a new request. Declining needs a reason (the shopper is told). */
export async function decideReturn(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const rt = await load(str(form, "returnId"));
  if (!rt || rt.status !== "requested") return { error: "This return has already been decided. Reload the page." };
  const to = str(form, "decision");
  if (to !== "approved" && to !== "declined") return { error: "Choose approve or decline." };
  const note = str(form, "note").slice(0, 500) || null;
  if (to === "declined" && !note) return { error: "Say why it's declined: the shopper sees this." };
  const { error } = await supabaseAdmin.rpc("transition_return", { p_return_id: rt.id, p_to: to, p_actor: staff.user.id, p_note: note ?? undefined });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, `return.${to}`, "return", rt.number, { note });
  done(rt.number);
  return { ok: true, message: to === "approved" ? "Approved. The shopper has the drop-off or pickup details." : "Declined. The shopper has been told." };
}

/**
 * The parcel is back. Staff record what they found and, per item, whether it goes back on the shelf
 * (a `returned` stock movement into the stock room) or is written off (no stock comes back).
 */
export async function receiveReturn(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const rt = await load(str(form, "returnId"));
  if (!rt || rt.status !== "approved") return { error: "Only approved returns can be received." };
  const sealed = str(form, "sealed") === "yes";
  const note = str(form, "note").slice(0, 500) || null;

  const { data: lines } = await supabaseAdmin.from("return_lines").select("id, qty, order_lines(id, variant_id, qty)").eq("return_id", rt.id);
  const outcome: Record<string, "restock" | "write_off"> = {};
  const restock: { variant_id: string; qty: number }[] = [];
  for (const l of lines ?? []) {
    const choice = str(form, `line-${l.id}`) === "restock" ? "restock" : "write_off";
    outcome[l.id] = choice;
    if (choice !== "restock") continue;
    const ol = l.order_lines as unknown as { id: string; variant_id: string | null; qty: number } | null;
    if (ol?.variant_id) {
      restock.push({ variant_id: ol.variant_id, qty: l.qty });
    } else if (ol) {
      // A set: its items go back on the shelf, in proportion to the sets returned.
      const { data: parts } = await supabaseAdmin.from("order_lines").select("variant_id, qty").eq("parent_line_id", ol.id);
      for (const p of parts ?? []) {
        if (p.variant_id) restock.push({ variant_id: p.variant_id, qty: Math.max(1, Math.round((p.qty * l.qty) / Math.max(1, ol.qty))) });
      }
    }
  }

  const { error } = await supabaseAdmin.rpc("transition_return", { p_return_id: rt.id, p_to: "received", p_actor: staff.user.id, p_note: note ?? undefined });
  if (error) return { error: error.message };
  const anyBack = Object.values(outcome).includes("restock");
  const { error: checkError } = await supabaseAdmin
    .from("returns")
    .update({ received_check: { sealed, note, lines: outcome, by: staff.user.id } as never, outcome: anyBack ? "restock" : "write_off" })
    .eq("id", rt.id);
  if (checkError) console.error("return check", rt.number, checkError.message);
  if (restock.length) {
    const { error: stockError } = await supabaseAdmin.from("stock_movements").insert(
      restock.map((r) => ({ variant_id: r.variant_id, location_id: "warehouse", qty: r.qty, reason: "returned" as const, order_id: rt.order_id, staff_id: staff.user.id, note: `Return ${rt.number}` })),
    );
    if (stockError) return { error: `Received, but the stock didn't update: ${stockError.message}. Adjust it in Inventory.` };
  }
  await audit({ id: staff.user.id, role: staff.role }, "return.received", "return", rt.number, { sealed, outcome });
  done(rt.number);
  return { ok: true, message: `Received${restock.length ? `, ${restock.reduce((s, r) => s + r.qty, 0)} back on the shelf` : ""}. Now refund it.` };
}

/** Refund a received return (owners and managers), or close it without one. */
export async function refundReturn(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner", "manager"]);
  const rt = await load(str(form, "returnId"));
  if (!rt || rt.status !== "received") return { error: "Only received returns can be refunded." };

  if (str(form, "close") === "yes") {
    const note = str(form, "note").slice(0, 500);
    if (!note) return { error: "Say why there is no refund: the shopper sees this." };
    const { error } = await supabaseAdmin.rpc("transition_return", { p_return_id: rt.id, p_to: "written_off", p_actor: staff.user.id, p_note: note });
    if (error) return { error: error.message };
    await audit({ id: staff.user.id, role: staff.role }, "return.closed", "return", rt.number, { note });
    done(rt.number);
    return { ok: true, message: "Closed without a refund." };
  }

  const amount = Number(str(form, "amount").replace(/[^\d]/g, ""));
  const how = str(form, "refundHow") as RefundHow;
  if (!["paystack", "store_credit", "manual"].includes(how)) return { error: "Choose how to refund." };
  const r = await issueRefund({ orderId: rt.order_id, returnId: rt.id, amount, how, reason: `Return ${rt.number}`, actorId: staff.user.id });
  if ("error" in r) return { error: r.error };
  await supabaseAdmin.from("returns").update({ refund_ngn: amount }).eq("id", rt.id);
  const { error } = await supabaseAdmin.rpc("transition_return", { p_return_id: rt.id, p_to: "refunded", p_actor: staff.user.id, p_note: `Refund ₦${amount.toLocaleString("en-NG")} (${how})` });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "return.refunded", "return", rt.number, { amount, how, code: r.code });
  done(rt.number);
  return { ok: true, message: r.code ? `Refunded as store credit ${r.code}.` : "Refunded." };
}
