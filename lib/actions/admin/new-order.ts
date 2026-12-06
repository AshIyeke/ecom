"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import { getCatalogue } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { normalisePhone, NIGERIAN_STATES } from "@/lib/domain/checkout";
import { enqueue, processOutbox } from "@/lib/notify/send";
import { orderToken, siteUrl } from "@/lib/order-link";
import { naira, sizeLabel } from "@/lib/format";
import type { AdminFormState } from "./orders";

const SELLERS = ["owner", "manager"] as const;

// ---------------------------------------------------------------------------
// Customer and product search
// ---------------------------------------------------------------------------

export type FoundCustomer = {
  key: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  orders: number;
  lastStreet: string | null;
  lastArea: string | null;
  lastState: string | null;
};

const like = (q: string) => `%${q.replace(/[%_,()]/g, " ").trim()}%`;

/** Customers by name, email or phone (last digits are enough): accounts first, then people who ordered as guests. */
export async function findCustomers(query: string): Promise<FoundCustomer[]> {
  await requireStaff([...SELLERS]);
  const q = query.trim();
  if (q.length < 2) return [];
  const digits = q.replace(/\D/g, "");
  const p = like(digits.length >= 3 && digits.length === q.replace(/[\s+-]/g, "").length ? digits : q);

  const [profiles, orders] = await Promise.all([
    supabaseAdmin.from("profiles").select("id, first_name, last_name, email, phone")
      .or(`first_name.ilike.${p},last_name.ilike.${p},email.ilike.${p},phone.ilike.${p}`).limit(8),
    supabaseAdmin.from("orders").select("user_id, first_name, last_name, email, phone, address, placed_at")
      .or(`first_name.ilike.${p},last_name.ilike.${p},email.ilike.${p},phone.ilike.${p}`)
      .order("placed_at", { ascending: false }).limit(40),
  ]);
  // Staff are not customers.
  const { data: staffRows } = await supabaseAdmin.from("user_roles").select("user_id, roles!inner(role_name)").neq("roles.role_name", "user");
  const staff = new Set((staffRows ?? []).map((r) => r.user_id));

  const byEmail = new Map<string, FoundCustomer>();
  for (const pr of profiles.data ?? []) {
    if (staff.has(pr.id) || !pr.email) continue;
    byEmail.set(pr.email.toLowerCase(), {
      key: pr.id, userId: pr.id, firstName: pr.first_name ?? "", lastName: pr.last_name ?? "", email: pr.email.toLowerCase(), phone: pr.phone,
      orders: 0, lastStreet: null, lastArea: null, lastState: null,
    });
  }
  // Earlier orders: counts and the last address (and guests who never made an account).
  const emails = [...new Set([...(orders.data ?? []).map((o) => o.email.toLowerCase()), ...byEmail.keys()])].slice(0, 20);
  const { data: history } = emails.length
    ? await supabaseAdmin.from("orders").select("user_id, first_name, last_name, email, phone, address, status, placed_at").in("email", emails).order("placed_at", { ascending: false })
    : { data: [] };
  for (const o of history ?? []) {
    if (o.user_id && staff.has(o.user_id)) continue;
    const k = o.email.toLowerCase();
    let c = byEmail.get(k);
    if (!c) {
      c = { key: k, userId: o.user_id, firstName: o.first_name ?? "", lastName: o.last_name ?? "", email: k, phone: o.phone, orders: 0, lastStreet: null, lastArea: null, lastState: null };
      byEmail.set(k, c);
    }
    if (o.status !== "cancelled") c.orders += 1;
    c.phone ??= o.phone;
    const a = o.address as { street?: string; area?: string; state?: string } | null;
    if (a?.street && !c.lastStreet) {
      c.lastStreet = a.street;
      c.lastArea = a.area ?? null;
      c.lastState = a.state ?? null;
    }
  }
  return [...byEmail.values()].slice(0, 6);
}

export type ProductChoice = {
  variantId: string;
  productId: string;
  name: string;
  sizeMl: number | null;
  isSample: boolean;
  price: number;
  available: number;
  image: string | null;
  own: boolean;
};

const nameOf = (p: { shelf: string; brandName: string; displayName: string }) => (p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`);

/** Sizes in stock whose product name or brand holds every word typed. */
export async function findProducts(query: string): Promise<ProductChoice[]> {
  await requireStaff([...SELLERS]);
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const catalogue = await getCatalogue();
  const out: ProductChoice[] = [];
  for (const p of catalogue) {
    const hay = `${p.brandName} ${p.name} ${p.displayName}`.toLowerCase();
    if (!words.every((w) => hay.includes(w))) continue;
    for (const v of p.variants) {
      if (v.available <= 0) continue;
      out.push({ variantId: v.id, productId: p.id, name: nameOf(p), sizeMl: v.sizeMl, isSample: v.isSample, price: v.price, available: v.available, image: p.image?.url ?? null, own: p.shelf === "own" });
    }
    if (out.length >= 12) break;
  }
  return out.slice(0, 12);
}

// ---------------------------------------------------------------------------
// Draft: a staff-only bag priced by quote_cart while the order is put together
// ---------------------------------------------------------------------------

const DELIVERY = ["same-day", "next-day", "pickup", "nationwide"] as const;

const draftSchema = z.object({
  cartId: z.string().uuid().nullable(),
  lines: z.array(z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(20) })).max(30),
  method: z.enum(DELIVERY),
  wrap: z.boolean(),
  message: z.string().trim().max(200).optional(),
});
export type DraftInput = z.input<typeof draftSchema>;

export type DraftQuote = {
  cartId: string | null;
  lines: { variantId: string; name: string; sizeMl: number | null; qty: number; unitPrice: number; lineTotal: number; available: number; image: string | null }[];
  sample: { productId: string; name: string } | null;
  problems: string[];
  subtotal: number;
  deliveryFee: number;
  giftWrap: number;
  total: number;
};

const EMPTY: Omit<DraftQuote, "cartId"> = { lines: [], sample: null, problems: [], subtotal: 0, deliveryFee: 0, giftWrap: 0, total: 0 };

async function writeDraft(d: z.output<typeof draftSchema>): Promise<DraftQuote> {
  if (!d.lines.length) return { cartId: d.cartId, ...EMPTY };
  const catalogue = await getCatalogue();
  const byVariant = new Map(catalogue.flatMap((p) => p.variants.map((v) => [v.id, { p, v }] as const)));

  // One of our own perfumes in full size earns a free 2 ml sample of it (settings.samples).
  const settings = await getSettings();
  const ownFull = d.lines.map((l) => byVariant.get(l.variantId)).find((x) => x && x.p.shelf === "own" && !x.v.isSample && x.p.type === "perfume");
  const sampleVariant = ownFull?.p.variants.find((v) => v.isSample && v.available > 0);
  const sample = settings.samples.free_per_order > 0 && ownFull && sampleVariant ? { productId: ownFull.p.id, name: ownFull.p.displayName } : null;

  let cartId = d.cartId;
  if (cartId) {
    const { data } = await supabaseAdmin.from("carts").select("id").eq("id", cartId).eq("staff_draft", true).is("converted_order_id", null).maybeSingle();
    if (!data) cartId = null;
  }
  const gift = d.wrap ? { wrap: true, message: d.message || undefined } : {};
  if (!cartId) {
    const { data, error } = await supabaseAdmin.from("carts").insert({ staff_draft: true, gift, free_samples: sample ? [sample.productId] : [] }).select("id").single();
    if (error) throw new Error(`draft cart: ${error.message}`);
    cartId = data.id;
  } else {
    await supabaseAdmin.from("carts").update({ gift, free_samples: sample ? [sample.productId] : [] }).eq("id", cartId);
  }
  await supabaseAdmin.from("cart_lines").delete().eq("cart_id", cartId);
  const merged = new Map<string, number>();
  for (const l of d.lines) merged.set(l.variantId, Math.min(20, (merged.get(l.variantId) ?? 0) + l.qty));
  const { error: lineErr } = await supabaseAdmin.from("cart_lines").insert([...merged].map(([variant_id, qty]) => ({ cart_id: cartId!, variant_id, qty })));
  if (lineErr) throw new Error(`draft lines: ${lineErr.message}`);

  const { data: q, error } = await supabaseAdmin.rpc("quote_cart", { p_cart_id: cartId, p_delivery_method: d.method });
  if (error) throw new Error(`quote_cart: ${error.message}`);
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const quote = q as any;
  const problems: string[] = (quote.problems ?? []).map((pr: any) => {
    const hit = pr.variant_id ? byVariant.get(pr.variant_id) : null;
    const what = hit ? `${nameOf(hit.p)}, ${sizeLabel(hit.v.sizeMl, hit.v.isSample)}` : "An item";
    return pr.error === "stock" ? (pr.available > 0 ? `${what}: only ${pr.available} left.` : `${what} is sold out.`) : `${what} is no longer for sale.`;
  });
  return {
    cartId,
    lines: (quote.lines ?? []).map((l: any) => {
      const hit = byVariant.get(l.variant_id);
      return {
        variantId: l.variant_id,
        name: hit ? nameOf(hit.p) : l.name,
        sizeMl: hit?.v.sizeMl ?? (l.size_ml ? Number(l.size_ml) : null),
        qty: l.qty,
        unitPrice: l.unit_price,
        lineTotal: l.line_total,
        available: hit?.v.available ?? 0,
        image: hit?.p.image?.url ?? null,
      };
    }),
    /* eslint-enable @typescript-eslint/no-explicit-any */
    sample,
    problems,
    subtotal: quote.subtotal_ngn ?? 0,
    deliveryFee: quote.delivery_fee_ngn ?? 0,
    giftWrap: quote.gift_wrap_ngn ?? 0,
    total: quote.total_ngn ?? 0,
  };
}

/** Re-prices the order being put together (every change on the New order screen). */
export async function quoteDraft(input: DraftInput): Promise<DraftQuote | { error: string }> {
  await requireStaff([...SELLERS]);
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the items and delivery." };
  try {
    return await writeDraft(parsed.data);
  } catch (e) {
    console.error("quoteDraft", e);
    return { error: "Prices didn't load. Try again." };
  }
}

// ---------------------------------------------------------------------------
// Create the order
// ---------------------------------------------------------------------------

const SOURCES = { whatsapp: "whatsapp", phone: "phone", in_person: "pos", instagram: "instagram" } as const;
export type CameBy = keyof typeof SOURCES;
const CAME_LABEL: Record<CameBy, string> = { whatsapp: "WhatsApp", phone: "a phone call", in_person: "in person", instagram: "Instagram" };

const createSchema = draftSchema.extend({
  customer: z.object({
    userId: z.string().uuid().nullable(),
    firstName: z.string().trim().min(1, "Add their first name.").max(60),
    lastName: z.string().trim().max(60),
    email: z.string().trim().toLowerCase().email("Add an email for the receipt."),
    phone: z.string().trim().min(7, "Add their phone number.").max(20),
  }),
  cameBy: z.enum(["whatsapp", "phone", "in_person", "instagram"]),
  street: z.string().trim().max(160),
  area: z.string().trim().max(80),
  state: z.enum(NIGERIAN_STATES).default("Lagos"),
  pay: z.enum(["link", "transfer", "paid"]),
});
export type CreateInput = z.input<typeof createSchema>;
export type CreateResult =
  | { ok: true; number: string; total: number; pay: "link" | "transfer" | "paid"; link: string; whatsapp: string | null; emailed: boolean; paid: boolean }
  | { ok: false; message: string };

/** The message the shopper gets with their link (Figma 441:71). */
function linkMessage(o: { firstName: string; items: string[]; method: string; area: string; total: number; link: string; minutes: number }) {
  const items = o.items.length > 1 ? `${o.items.slice(0, -1).join(", ")} and ${o.items.at(-1)}` : o.items[0];
  const how = o.method === "pickup" ? "to collect from the atelier" : `with ${o.method} delivery${o.area ? ` to ${o.area}` : ""}`;
  return `Hi ${o.firstName}, thank you for your order with OUD & ORIGIN.\n\n${items}, ${how}. Total ${naira(o.total)}.\n\nPay here within ${o.minutes} minutes to keep them for you:\n${o.link}`;
}

export async function createStaffOrder(input: CreateInput): Promise<CreateResult> {
  const staff = await requireStaff([...SELLERS]);
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!d.lines.length) return { ok: false, message: "Add at least one item." };
  const phone = normalisePhone(d.customer.phone);
  if (!phone) return { ok: false, message: "That phone number doesn't look right." };
  if (d.method !== "pickup" && !d.street) return { ok: false, message: "Add the street for delivery." };
  if (d.method === "same-day" || d.method === "next-day") {
    if (d.state !== "Lagos") return { ok: false, message: "Same-day and next-day delivery are for Lagos addresses." };
  }

  let draft: DraftQuote;
  try {
    draft = await writeDraft(d);
  } catch (e) {
    console.error("createStaffOrder draft", e);
    return { ok: false, message: "Prices didn't load. Nothing was created; try again." };
  }
  if (draft.problems.length) return { ok: false, message: draft.problems.join(" ") };

  const name = `${d.customer.firstName} ${d.customer.lastName}`.trim();
  const { data: placed, error } = await supabaseAdmin.rpc("place_order", {
    p_cart_id: draft.cartId!,
    p_contact: { email: d.customer.email, phone, first_name: d.customer.firstName, last_name: d.customer.lastName, whatsapp_updates: d.cameBy === "whatsapp", sms_updates: false },
    p_address: (d.method === "pickup"
      ? null
      : { name, phone, street: d.street, area: d.area || null, state: d.state, country: "Nigeria", landmark: null, zone: d.method }) as never,
    p_delivery: { method: d.method },
    p_payment_method: d.pay === "transfer" ? "bank_transfer" : "card",
  });
  if (error) {
    console.error("staff place_order", error);
    return { ok: false, message: error.message.startsWith("BAG_CHANGED") ? "Stock changed while you were adding items. Check the items and try again." : "The order wasn't created. Try again." };
  }
  const order = placed as { order_id: string; number: string; total_ngn: number; email: string; expires_at: string };

  // Staff orders: the account it belongs to (the draft bag never had one), where it came from, and who took it.
  await Promise.all([
    supabaseAdmin.from("orders").update({ source: SOURCES[d.cameBy], user_id: d.customer.userId }).eq("id", order.order_id),
    supabaseAdmin.from("carts").update({ converted_order_id: order.order_id }).eq("id", draft.cartId!),
    supabaseAdmin.from("order_events").update({ note: `Taken by staff, by ${CAME_LABEL[d.cameBy]}`, actor_id: staff.user.id, actor_kind: "staff" }).eq("order_id", order.order_id).eq("kind", "status").eq("to_status", "awaiting_payment"),
  ]);
  await audit({ id: staff.user.id, role: staff.role }, "order.create", "order", order.order_id, { number: order.number, source: SOURCES[d.cameBy], pay: d.pay, total_ngn: order.total_ngn });

  const settings = await getSettings();
  const token = orderToken(order.number);
  const link = `${siteUrl()}/pay/${order.number}?t=${token}`;
  let paid = false;
  let emailed = false;

  if (d.pay === "paid") {
    paid = (await recordManualPayment(order.order_id, order.number, order.total_ngn, "in_person", staff.user.id)) === "paid";
  } else if (d.pay === "link") {
    await enqueue({ template: "payment_link", payload: { order_id: order.order_id, number: order.number }, email: order.email, orderId: order.order_id, dedupe: `payment_link:${order.number}` });
    emailed = !/@example\.(com|org|net)$/i.test(order.email);
  }
  after(() => processOutbox({ orderId: order.order_id }).catch((e) => console.error("outbox", e)));
  revalidatePath("/admin/orders");

  const minutes = settings.payments.bank_transfer_hold_minutes;
  const digits = phone.replace(/\D/g, "");
  const text = linkMessage({
    firstName: d.customer.firstName,
    items: draft.lines.map((l) => `${l.qty > 1 ? `${l.qty} × ` : ""}${l.name}, ${sizeLabel(l.sizeMl)}`),
    method: d.method,
    area: d.area || d.street,
    total: order.total_ngn,
    link,
    minutes,
  });
  return {
    ok: true,
    number: order.number,
    total: order.total_ngn,
    pay: d.pay,
    link,
    whatsapp: d.pay === "link" ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null,
    emailed,
    paid,
  };
}

/**
 * Money that reached the shop outside Paystack (cash or card at the atelier, a transfer
 * to the shop's own account). Goes through mark_order_paid like any other payment.
 */
async function recordManualPayment(orderId: string, number: string, amount: number, channel: "in_person" | "bank_transfer", staffId: string) {
  const reference = `${number}-M${Date.now().toString(36).toUpperCase()}`;
  const { error } = await supabaseAdmin.from("payments").insert({ order_id: orderId, provider: "manual", reference, channel, amount_ngn: amount });
  if (error) {
    console.error("manual payment", error);
    return "failed";
  }
  const { data } = await supabaseAdmin.rpc("mark_order_paid", { p_reference: reference, p_amount_ngn: amount, p_currency: "NGN", p_channel: channel, p_raw: { recorded_by: "staff" } });
  if (data === "paid") {
    if (channel === "bank_transfer") await supabaseAdmin.from("orders").update({ payment_method: "bank_transfer" }).eq("id", orderId);
    await supabaseAdmin.from("order_events").insert({
      order_id: orderId, kind: "payment", actor_kind: "staff", actor_id: staffId,
      note: `${naira(amount)} ${channel === "in_person" ? "paid in person" : "transfer confirmed"} (recorded by staff)`,
    });
  }
  return data as string;
}

/** "They send it, you confirm": staff record a payment that came in by hand. */
export async function confirmPayment(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...SELLERS]);
  const id = String(form.get("orderId") ?? "");
  const how = form.get("how") === "in_person" ? "in_person" : "bank_transfer";
  const { data: o } = await supabaseAdmin.from("orders").select("id, number, status, total_ngn").eq("id", id).maybeSingle();
  if (!o) return { error: "Order not found." };
  if (o.status !== "awaiting_payment") return { error: "This order isn't waiting for payment." };
  const outcome = await recordManualPayment(o.id, o.number, o.total_ngn, how, staff.user.id);
  if (outcome !== "paid") return { error: "The payment wasn't recorded. Try again." };
  await audit({ id: staff.user.id, role: staff.role }, "order.payment_confirmed", "order", o.id, { number: o.number, how, amount_ngn: o.total_ngn });
  after(() => processOutbox({ orderId: o.id }).catch((e) => console.error("outbox", e)));
  revalidatePath(`/admin/orders/${o.number}`);
  revalidatePath("/admin/orders");
  return { ok: true, message: "Marked as paid. It's in the packing queue.", at: Date.now() };
}
