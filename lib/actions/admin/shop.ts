"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { after } from "next/server";
import { enqueue, processOutbox } from "@/lib/notify/send";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import { getAt, SETTING_GROUPS, setAt } from "@/lib/admin/settings-fields";
import type { AdminFormState } from "@/lib/actions/admin/orders";
import type { Json } from "@/types/database";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Saves one settings group. Only the listed fields change; everything else in the row is kept. */
export async function saveSettingsGroup(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner"]);
  const group = SETTING_GROUPS.find((g) => g.key === str(form, "group"));
  if (!group) return { error: "Unknown settings group." };
  const { data: row } = await supabaseAdmin.from("settings").select("value").eq("key", group.key).maybeSingle();
  let value: unknown = row?.value ?? {};
  const changed: Record<string, [unknown, unknown]> = {};

  for (const [i, f] of group.fields.entries()) {
    const raw = str(form, `f${i}`);
    let next: unknown;
    switch (f.kind) {
      case "bool":
        next = form.get(`f${i}`) === "on";
        break;
      case "text":
        if (!raw) {
          if (f.nullable) { next = null; break; }
          return { error: `${f.label}: fill this in.` };
        }
        next = raw.slice(0, 300);
        break;
      case "time":
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw)) return { error: `${f.label}: use a time like 14:00.` };
        next = raw;
        break;
      case "emails": {
        const list = raw.split(/[,\s]+/).filter(Boolean).map((e) => e.toLowerCase());
        if (!list.length || list.some((e) => !z.email().safeParse(e).success)) return { error: `${f.label}: enter valid emails.` };
        next = [...new Set(list)];
        break;
      }
      default: {
        if (!raw && f.nullable) { next = null; break; }
        const n = Number(raw.replace(/[₦,\s%]/g, ""));
        if (!raw || !Number.isFinite(n) || n < 0) return { error: `${f.label}: enter a number.` };
        if (f.kind !== "percent" && !Number.isInteger(n)) return { error: `${f.label}: whole numbers only.` };
        if ((f.min != null && n < f.min) || (f.max != null && n > f.max)) return { error: `${f.label}: between ${f.min ?? 0} and ${f.max}.` };
        next = f.kind === "percent" ? Math.round(n * 10) / 1000 : n;
      }
    }
    const before = getAt(value, f.path);
    if (JSON.stringify(before) === JSON.stringify(next)) continue;
    const updated = setAt(value, f.path, next);
    if (updated === false) return { error: `${f.label} no longer exists in the stored settings.` };
    value = updated;
    changed[f.path] = [before ?? null, next];
  }

  if (!Object.keys(changed).length) return { ok: true, message: "Nothing changed." };
  const { error } = row
    ? await supabaseAdmin.from("settings").update({ value: value as NonNullable<Json>, updated_by: staff.user.id, updated_at: new Date().toISOString() }).eq("key", group.key)
    : await supabaseAdmin.from("settings").insert({ key: group.key, value: value as NonNullable<Json>, updated_by: staff.user.id });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "settings.update", "settings", group.key, changed);
  updateTag("settings");
  revalidatePath("/admin/settings");
  return { ok: true, message: `Saved. ${Object.keys(changed).length} ${Object.keys(changed).length === 1 ? "change" : "changes"}.` };
}

/** Switch emails on or off per message template. */
export async function saveTemplates(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner"]);
  const { data: all } = await supabaseAdmin.from("message_templates").select("key, email_enabled");
  const flips = (all ?? []).filter((t) => (form.get(`t-${t.key}`) === "on") !== t.email_enabled);
  for (const t of flips) {
    const { error } = await supabaseAdmin.from("message_templates").update({ email_enabled: !t.email_enabled }).eq("key", t.key);
    if (error) return { error: error.message };
  }
  if (!flips.length) return { ok: true, message: "Nothing changed." };
  await audit({ id: staff.user.id, role: staff.role }, "settings.templates", "settings", "message_templates", Object.fromEntries(flips.map((t) => [t.key, !t.email_enabled])));
  revalidatePath("/admin/settings");
  return { ok: true, message: `Saved. ${flips.length} switched.` };
}

const ROLES = ["owner", "manager", "fulfilment", "user"] as const;

async function ownerCount() {
  const { count } = await supabaseAdmin.from("user_roles").select("user_id, roles!inner(role_name)", { count: "exact", head: true }).in("roles.role_name", ["owner", "admin"]);
  return count ?? 0;
}

/** Change a staff member's role, or take staff access away ("user"). */
export async function setStaffRole(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner"]);
  const userId = str(form, "userId");
  const role = str(form, "role") as (typeof ROLES)[number];
  if (!ROLES.includes(role)) return { error: "Choose a role." };
  const { data: cur } = await supabaseAdmin.from("user_roles").select("roles(role_name)").eq("user_id", userId).maybeSingle();
  const was = (cur?.roles as unknown as { role_name: string } | null)?.role_name;
  if ((was === "owner" || was === "admin") && role !== "owner" && (await ownerCount()) <= 1) return { error: "The shop needs at least one owner." };
  const { error } = await supabaseAdmin.rpc("set_staff_role", { p_user_id: userId, p_role: role });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, role === "user" ? "staff.remove" : "staff.role", "staff", userId, { from: was, to: role });
  revalidatePath("/admin/staff");
  return { ok: true, message: role === "user" ? "Staff access removed." : "Role changed. It applies on their next page load." };
}

/** Give someone staff access by email. Creates the account if needed; they sign in with an email code. */
export async function addStaff(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner"]);
  const email = str(form, "email").toLowerCase();
  const role = str(form, "role") as (typeof ROLES)[number];
  if (!z.email().safeParse(email).success) return { error: "Enter a valid email." };
  if (!["owner", "manager", "fulfilment"].includes(role)) return { error: "Choose a role." };
  let { data: p } = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!p) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) return { error: error?.message ?? "Could not create the account." };
    p = { id: data.user.id };
  }
  const { error } = await supabaseAdmin.rpc("set_staff_role", { p_user_id: p.id, p_role: role });
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "staff.add", "staff", p.id, { email, role });
  // Team invite (Figma 531:4631): once per person and role.
  const { data: prof } = await supabaseAdmin.from("profiles").select("first_name").eq("id", p.id).maybeSingle();
  await enqueue({ template: "team_invite", payload: { role, first_name: prof?.first_name ?? null }, email, userId: p.id, dedupe: `team_invite:${p.id}:${role}` });
  after(() => processOutbox().catch((e) => console.error("outbox", e)));
  revalidatePath("/admin/staff");
  return { ok: true, message: `${email} can now sign in to admin with an email code.`, at: Date.now() };
}

/** Move a contact message between new, open, replied and closed. */
export async function setMessageStatus(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff(["owner", "manager"]);
  const id = str(form, "id");
  const status = str(form, "status");
  if (!["new", "open", "replied", "closed"].includes(status)) return { error: "Unknown status." };
  const { error } = await supabaseAdmin.from("contact_messages").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, `message.${status}`, "message", id);
  revalidatePath("/admin/inbox");
  return { ok: true, message: "Moved." };
}
