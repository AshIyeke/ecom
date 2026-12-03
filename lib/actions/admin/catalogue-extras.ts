"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import type { AdminFormState } from "@/lib/actions/admin/orders";

const MANAGERS: ("owner" | "manager")[] = ["owner", "manager"];
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Publish, hide, feature, and reply to a review. Ratings follow by trigger. */
export async function moderateReview(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(MANAGERS);
  const id = str(form, "reviewId");
  const status = str(form, "status");
  if (!["published", "hidden", "pending"].includes(status)) return { error: "Choose publish or hide." };
  const reply = str(form, "reply").slice(0, 1000) || null;
  const { data: before } = await supabaseAdmin.from("reviews").select("staff_reply").eq("id", id).maybeSingle();
  if (!before) return { error: "Review not found." };
  const { error } = await supabaseAdmin
    .from("reviews")
    .update({
      status: status as "published",
      featured: form.get("featured") === "on" && status === "published",
      staff_reply: reply,
      ...(reply !== before.staff_reply ? { staff_reply_at: reply ? new Date().toISOString() : null } : {}),
    })
    .eq("id", id);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, `review.${status}`, "review", id, { reply: !!reply });
  updateTag("catalogue");
  revalidatePath("/admin/reviews");
  return { ok: true, message: status === "published" ? "Published." : status === "hidden" ? "Hidden." : "Saved." };
}

const codeSchema = z.object({
  code: z.string().min(3, "Codes are 3 characters or more.").max(30).regex(/^[A-Z0-9-]+$/, "Letters, numbers and dashes only."),
  type: z.enum(["percent", "fixed", "free_delivery", "first_order", "store_credit", "discovery_credit", "referral"], "Choose the kind of code."),
  value: z.number().int().min(0),
  min_order_ngn: z.number().int().min(0).nullable(),
  max_discount_ngn: z.number().int().min(0).nullable(),
  max_uses: z.number().int().min(1).nullable(),
  max_uses_per_customer: z.number().int().min(1).nullable(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  first_order_only: z.boolean(),
  note: z.string().max(200).nullable(),
});
const int = (s: string) => (s === "" ? null : Number(s.replace(/[^\d]/g, "")));

export async function saveDiscount(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(MANAGERS);
  const id = str(form, "id") || null;
  const type = str(form, "type");
  const parsed = codeSchema.safeParse({
    code: str(form, "code").toUpperCase(),
    type,
    value: type === "free_delivery" ? 0 : (int(str(form, "value")) ?? -1),
    min_order_ngn: int(str(form, "min_order")),
    max_discount_ngn: int(str(form, "max_discount")),
    max_uses: int(str(form, "max_uses")),
    max_uses_per_customer: int(str(form, "per_customer")),
    starts_at: str(form, "starts") ? new Date(`${str(form, "starts")}T00:00:00+01:00`).toISOString() : null,
    ends_at: str(form, "ends") ? new Date(`${str(form, "ends")}T23:59:59+01:00`).toISOString() : null,
    first_order_only: form.get("first_order_only") === "on",
    note: str(form, "note") || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message.replace("Too small: expected number to be >=0", "Enter the amount.") };
  const d = parsed.data;
  if (d.type === "percent" && (d.value < 1 || d.value > 90)) return { error: "A percentage is between 1 and 90." };
  if (d.type !== "percent" && d.type !== "free_delivery" && d.value < 100) return { error: "Enter the naira amount off." };
  if (d.starts_at && d.ends_at && d.ends_at < d.starts_at) return { error: "It ends before it starts." };
  const row = { ...d, active: form.get("active") !== "off" };
  const { data, error } = id
    ? await supabaseAdmin.from("discount_codes").update(row).eq("id", id).select("id").single()
    : await supabaseAdmin.from("discount_codes").insert({ ...row, created_by: staff.user.id }).select("id").single();
  if (error) return { error: error.code === "23505" ? `${d.code} already exists.` : error.message };
  await audit({ id: staff.user.id, role: staff.role }, id ? "discount.update" : "discount.create", "discount", d.code, row);
  revalidatePath("/admin/discounts");
  void data;
  return { ok: true, message: id ? "Saved." : `${d.code} created.`, at: id ? undefined : Date.now() };
}

export async function toggleDiscount(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(MANAGERS);
  const id = str(form, "id");
  const active = str(form, "active") === "true";
  const { data, error } = await supabaseAdmin.from("discount_codes").update({ active }).eq("id", id).select("code").single();
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, active ? "discount.on" : "discount.off", "discount", data.code);
  revalidatePath("/admin/discounts");
  return { ok: true, message: active ? "Switched on." : "Switched off." };
}

/** Staff-only note on a customer. */
export async function saveCustomerNote(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(MANAGERS);
  const id = str(form, "userId");
  const note = str(form, "note").slice(0, 2000) || null;
  const { error } = await supabaseAdmin.from("profiles").update({ staff_notes: note }).eq("id", id);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "customer.note", "customer", id);
  revalidatePath(`/admin/customers/${id}`);
  return { ok: true, message: "Note saved." };
}
