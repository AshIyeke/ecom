"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import type { AdminFormState } from "@/lib/actions/admin/orders";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Reasons staff may record by hand. "sold" and "reserved_release" come only from orders. */
const IN = ["received", "returned", "count"] as const;
const OUT = ["damaged", "tester", "decanted", "count"] as const;

async function locationOk(id: string) {
  const { data } = await supabaseAdmin.from("locations").select("id").eq("id", id).maybeSingle();
  return !!data;
}

/**
 * One movement: units in (received, returned, count up) or out (damaged, tester, decanted, count down).
 * A count sets the shelf to the number counted and logs the difference.
 */
export async function adjustStock(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const variantId = str(form, "variantId");
  const location = str(form, "location");
  const reason = str(form, "reason");
  const note = str(form, "note").slice(0, 300) || null;
  if (!(await locationOk(location))) return { error: "Choose where." };
  const { data: v } = await supabaseAdmin.from("variants").select("sku").eq("id", variantId).maybeSingle();
  if (!v) return { error: "Size not found." };

  let qty: number;
  if (reason === "count") {
    const counted = Number(str(form, "qty"));
    if (!Number.isInteger(counted) || counted < 0) return { error: "Enter how many you counted." };
    const { data: lvl } = await supabaseAdmin.from("stock_levels").select("on_hand").eq("variant_id", variantId).eq("location_id", location).maybeSingle();
    qty = counted - (lvl?.on_hand ?? 0);
    if (qty === 0) return { ok: true, message: "Count matches: nothing to change." };
  } else {
    const n = Number(str(form, "qty"));
    if (!Number.isInteger(n) || n <= 0 || n > 10000) return { error: "Enter a whole number of units." };
    if ((IN as readonly string[]).includes(reason)) qty = n;
    else if ((OUT as readonly string[]).includes(reason)) qty = -n;
    else return { error: "Choose a reason." };
    if (qty < 0) {
      const { data: lvl } = await supabaseAdmin.from("stock_levels").select("on_hand").eq("variant_id", variantId).eq("location_id", location).maybeSingle();
      if ((lvl?.on_hand ?? 0) + qty < 0) return { error: `Only ${lvl?.on_hand ?? 0} there.` };
    }
    if (reason === "received" && staff.role === "fulfilment" && !note) return { error: "Add the supplier or delivery note." };
  }

  const { error } = await supabaseAdmin.from("stock_movements").insert({ variant_id: variantId, location_id: location, qty, reason: reason as "count", staff_id: staff.user.id, note });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, `stock.${reason}`, "variant", v.sku, { location, qty, note });
  updateTag("catalogue");
  revalidatePath(`/admin/inventory/${variantId}`);
  return { ok: true, message: `${qty > 0 ? "+" : ""}${qty} recorded.`, at: Date.now() };
}

/** Move units between the stock room and the atelier: two movements, out and in. */
export async function transferStock(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff();
  const variantId = str(form, "variantId");
  const from = str(form, "from");
  const to = str(form, "to");
  const n = Number(str(form, "qty"));
  if (from === to) return { error: "Choose two different places." };
  if (!(await locationOk(from)) || !(await locationOk(to))) return { error: "Choose where." };
  if (!Number.isInteger(n) || n <= 0) return { error: "Enter a whole number of units." };
  const { data: lvl } = await supabaseAdmin.from("stock_levels").select("on_hand").eq("variant_id", variantId).eq("location_id", from).maybeSingle();
  if ((lvl?.on_hand ?? 0) < n) return { error: `Only ${lvl?.on_hand ?? 0} there.` };
  const { data: v } = await supabaseAdmin.from("variants").select("sku").eq("id", variantId).maybeSingle();
  if (!v) return { error: "Size not found." };
  const { data: names } = await supabaseAdmin.from("locations").select("id, name").in("id", [from, to]);
  const nm = (id: string) => names?.find((l) => l.id === id)?.name ?? id;
  const note = `Transfer ${nm(from)} → ${nm(to)}`;
  const { error } = await supabaseAdmin.from("stock_movements").insert([
    { variant_id: variantId, location_id: from, qty: -n, reason: "transferred", staff_id: staff.user.id, note },
    { variant_id: variantId, location_id: to, qty: n, reason: "transferred", staff_id: staff.user.id, note },
  ]);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "stock.transfer", "variant", v.sku, { from, to, qty: n });
  revalidatePath(`/admin/inventory/${variantId}`);
  return { ok: true, message: `Moved ${n}.`, at: Date.now() };
}
