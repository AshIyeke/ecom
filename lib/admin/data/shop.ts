import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";

const STAFF_ROLES = ["owner", "manager", "fulfilment", "admin"];

/** Raw settings rows, straight from the table (not the shop's cached copy). */
export async function getSettingsRows() {
  const { data } = await supabaseAdmin.from("settings").select("key, value, updated_at");
  return Object.fromEntries((data ?? []).map((r) => [r.key, r])) as Record<string, { key: string; value: unknown; updated_at: string | null }>;
}

export async function listTemplates() {
  const { data } = await supabaseAdmin.from("message_templates").select("key, name, audience, email_enabled, marketing, phase, subject").order("audience").order("name");
  return data ?? [];
}

export async function listStaff() {
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("user_id, roles!inner(role_name)")
    .in("roles.role_name", STAFF_ROLES);
  const ids = (data ?? []).map((r) => r.user_id);
  const { data: people } = ids.length ? await supabaseAdmin.from("profiles").select("id, email, first_name, last_name").in("id", ids) : { data: [] };
  const { data: seen } = ids.length
    ? await supabaseAdmin.from("audit_log").select("actor_id, created_at").in("actor_id", ids).order("created_at", { ascending: false }).limit(500)
    : { data: [] };
  // Profiles made before emails were copied in have none: use the sign-in email.
  const missing = ids.filter((id) => !people?.find((x) => x.id === id)?.email);
  const authEmails = new Map(
    await Promise.all(missing.map(async (id) => [id, (await supabaseAdmin.auth.admin.getUserById(id)).data.user?.email ?? null] as const)),
  );
  return (data ?? [])
    .map((r) => {
      const p = people?.find((x) => x.id === r.user_id);
      const role = (r.roles as unknown as { role_name: string }).role_name;
      return {
        id: r.user_id,
        email: p?.email ?? authEmails.get(r.user_id) ?? "—",
        name: [p?.first_name, p?.last_name].filter(Boolean).join(" "),
        role: role === "admin" ? "owner" : role,
        lastAction: seen?.find((s) => s.actor_id === r.user_id)?.created_at ?? null,
      };
    })
    .sort((a, b) => ["owner", "manager", "fulfilment"].indexOf(a.role) - ["owner", "manager", "fulfilment"].indexOf(b.role) || a.email.localeCompare(b.email));
}

export const ACTIVITY_PAGE = 50;
export const AUDIT_ENTITIES = ["order", "return", "product", "variant", "review", "discount", "customer", "settings", "staff", "message"];

export async function listActivity({ entity, actor, page }: { entity: string; actor: string; page: number }) {
  let q = supabaseAdmin.from("audit_log").select("id, actor_id, actor_role, action, entity, entity_id, diff, created_at", { count: "exact" });
  if (entity) q = q.eq("entity", entity);
  if (actor) q = q.eq("actor_id", actor);
  const from = (page - 1) * ACTIVITY_PAGE;
  const { data, count } = await q.order("created_at", { ascending: false }).range(from, from + ACTIVITY_PAGE - 1);
  const ids = [...new Set((data ?? []).map((r) => r.actor_id).filter(Boolean))] as string[];
  const { data: people } = ids.length ? await supabaseAdmin.from("profiles").select("id, email").in("id", ids) : { data: [] };
  return {
    rows: (data ?? []).map((r) => ({ ...r, who: people?.find((p) => p.id === r.actor_id)?.email ?? (r.actor_id ? "removed user" : "system") })),
    total: count ?? 0,
  };
}

export const INBOX_TABS = [
  ["new", "New"],
  ["open", "Open"],
  ["replied", "Replied"],
  ["closed", "Closed"],
] as const;

export async function listInbox(tab: string) {
  const status = INBOX_TABS.find(([k]) => k === tab)?.[0] ?? "new";
  const [{ data }, counts] = await Promise.all([
    supabaseAdmin.from("contact_messages").select("*").eq("status", status).order("created_at", { ascending: status === "new" || status === "open" }).limit(100),
    Promise.all(INBOX_TABS.map(([k]) => supabaseAdmin.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", k))),
  ]);
  return { rows: data ?? [], counts: Object.fromEntries(INBOX_TABS.map(([k], i) => [k, counts[i].count ?? 0])) as Record<string, number> };
}

/**
 * Which logged things still exist, as "entity:id" keys, so the activity log
 * only links to pages that open (deleted products, test returns stay as text).
 */
export async function existingEntities(rows: { entity: string; entity_id: string | null }[]): Promise<Set<string>> {
  const ids = (e: string) => [...new Set(rows.filter((r) => r.entity === e && r.entity_id).map((r) => r.entity_id!))];
  const uuid = (xs: string[]) => xs.filter((x) => /^[0-9a-f-]{36}$/.test(x));
  const [orders, returns, products, customers] = await Promise.all([
    ids("order").length ? supabaseAdmin.from("orders").select("number").in("number", ids("order")) : null,
    ids("return").length ? supabaseAdmin.from("returns").select("number").in("number", ids("return")) : null,
    uuid(ids("product")).length ? supabaseAdmin.from("products").select("id").in("id", uuid(ids("product"))) : null,
    uuid(ids("customer")).length ? supabaseAdmin.from("profiles").select("id").in("id", uuid(ids("customer"))) : null,
  ]);
  return new Set([
    ...(orders?.data ?? []).map((r) => `order:${r.number}`),
    ...(returns?.data ?? []).map((r) => `return:${r.number}`),
    ...(products?.data ?? []).map((r) => `product:${r.id}`),
    ...(customers?.data ?? []).map((r) => `customer:${r.id}`),
  ]);
}
