/**
 * The open decisions the owner can change from Settings. Each field points into one
 * `settings` row by path; `methods[same-day].fee_ngn` picks an array item by id.
 * Anything not listed here keeps its stored value.
 */
export type SettingField = {
  path: string;
  label: string;
  kind: "int" | "naira" | "percent" | "text" | "bool" | "time" | "emails";
  min?: number;
  max?: number;
  hint?: string;
  nullable?: boolean;
};
export type SettingGroup = { key: string; title: string; intro?: string; fields: SettingField[] };

export const SETTING_GROUPS: SettingGroup[] = [
  {
    key: "maintenance",
    title: "Shop open or closed",
    fields: [
      { path: "enabled", label: "Close the shop for maintenance (staff can still browse it)", kind: "bool" },
      { path: "message", label: "Message shoppers see", kind: "text" },
    ],
  },
  {
    key: "delivery",
    title: "Delivery",
    fields: [
      { path: "same_day_cutoff", label: "Same-day cut-off (Lagos time)", kind: "time" },
      { path: "free_delivery_threshold", label: "Free delivery over (₦)", kind: "naira", nullable: true, hint: "Leave empty for no free delivery." },
      { path: "methods[same-day].fee_ngn", label: "Same-day fee (₦)", kind: "naira" },
      { path: "methods[same-day].window", label: "Same-day window", kind: "text" },
      { path: "methods[next-day].fee_ngn", label: "Next-day fee (₦)", kind: "naira" },
      { path: "methods[next-day].window", label: "Next-day window", kind: "text" },
      { path: "methods[nationwide].fee_ngn", label: "Nationwide fee (₦)", kind: "naira" },
      { path: "methods[nationwide].days", label: "Nationwide takes", kind: "text" },
      { path: "methods[worldwide].fee_from_ngn", label: "Worldwide from (₦)", kind: "naira" },
      { path: "methods[pickup].where", label: "Pickup address", kind: "text" },
    ],
  },
  {
    key: "payments",
    title: "Payments",
    fields: [
      { path: "bank_transfer_hold_minutes", label: "Minutes to pay by transfer (stock held meanwhile)", kind: "int", min: 10, max: 120 },
      { path: "pay_on_delivery", label: "Offer pay on delivery", kind: "bool", hint: "Not built into checkout yet: leave off." },
    ],
  },
  {
    key: "returns",
    title: "Returns",
    fields: [
      { path: "window_days", label: "Days after delivery to ask for a return", kind: "int", min: 0, max: 60 },
      { path: "drop_off_days", label: "Days to bring it back once approved", kind: "int", min: 1, max: 30 },
      { path: "damage_report_hours", label: "Hours to report damage on arrival", kind: "int", min: 1, max: 168 },
      { path: "refund_working_days", label: "Working days a refund takes (told to shoppers)", kind: "int", min: 1, max: 30 },
      { path: "methods[rider_pickup].fee_ngn", label: "Rider pickup fee (₦)", kind: "naira" },
      { path: "delivery_fee_refunded", label: "Refund the delivery fee too", kind: "bool" },
    ],
  },
  {
    key: "samples",
    title: "Samples",
    fields: [
      { path: "free_per_order", label: "Free samples per order", kind: "int", min: 0, max: 5 },
      { path: "paid_sample_ngn", label: "Price of a paid sample (₦)", kind: "naira" },
    ],
  },
  {
    key: "gifting",
    title: "Gifting",
    fields: [
      { path: "gift_wrap_ngn", label: "Gift wrap (₦)", kind: "naira" },
      { path: "message_max_chars", label: "Gift message length", kind: "int", min: 50, max: 500 },
    ],
  },
  {
    key: "layering",
    title: "Layering sets",
    fields: [{ path: "discount", label: "Discount on a layering pair (%)", kind: "percent", min: 0, max: 50 }],
  },
  {
    key: "discovery_credit",
    title: "Discovery credit",
    fields: [{ path: "window_days", label: "Days to use the credit from a discovery set", kind: "int", min: 7, max: 365 }],
  },
  {
    key: "orders",
    title: "Stock",
    fields: [{ path: "low_stock_under", label: "Call a size low when fewer than", kind: "int", min: 0, max: 100 }],
  },
  {
    key: "sign_in",
    title: "Sign-in codes",
    fields: [
      { path: "tries", label: "Wrong tries before a new code is needed", kind: "int", min: 1, max: 10 },
      { path: "code_minutes", label: "Minutes a code works", kind: "int", min: 5, max: 60, hint: "Supabase's own code expiry must be at least this long." },
    ],
  },
  {
    key: "staff_alerts",
    title: "Staff alerts",
    fields: [{ path: "emails", label: "Send new-order, low-stock and payment alerts to", kind: "emails", hint: "One or more emails, separated by commas." }],
  },
  {
    key: "atelier",
    title: "Atelier",
    fields: [
      { path: "address", label: "Address", kind: "text" },
      { path: "hours.mon_fri", label: "Monday to Friday", kind: "text" },
      { path: "hours.sat", label: "Saturday", kind: "text" },
      { path: "hours.sun", label: "Sunday", kind: "text" },
      { path: "whatsapp", label: "WhatsApp number", kind: "text", nullable: true, hint: "Shown on Contact and Help. Leave empty to hide the WhatsApp buttons." },
      { path: "email", label: "Shop email", kind: "text", nullable: true, hint: "For Email us buttons. Leave empty to hide them." },
      { path: "instagram", label: "Instagram handle", kind: "text", nullable: true, hint: "Like @oudandorigin. Leave empty to hide." },
    ],
  },
  {
    key: "loyalty",
    title: "Loyalty",
    intro: "Points are not built into checkout yet. Keep this off until they are.",
    fields: [{ path: "enabled", label: "Loyalty points on", kind: "bool" }],
  },
];

type Seg = { key: string; id?: string };
const parse = (path: string): Seg[] => path.split(".").map((p) => { const m = /^(\w+)\[([^\]]+)\]$/.exec(p); return m ? { key: m[1], id: m[2] } : { key: p }; });

export function getAt(obj: unknown, path: string): unknown {
  let cur = obj as Record<string, unknown> | undefined;
  for (const s of parse(path)) {
    if (cur == null) return undefined;
    let next = cur[s.key] as unknown;
    if (s.id) next = (next as { id: string }[] | undefined)?.find((x) => x.id === s.id);
    cur = next as Record<string, unknown> | undefined;
  }
  return cur;
}

/** Returns a copy with the value set; false when the path does not exist (eg an array item that is gone). */
export function setAt<T>(obj: T, path: string, value: unknown): T | false {
  const copy = structuredClone(obj) as Record<string, unknown>;
  const segs = parse(path);
  let cur: Record<string, unknown> = copy;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const last = i === segs.length - 1;
    if (s.id) {
      const item = (cur[s.key] as { id: string }[] | undefined)?.find((x) => x.id === s.id) as Record<string, unknown> | undefined;
      if (!item) return false;
      if (last) return false;
      cur = item;
    } else if (last) {
      cur[s.key] = value;
    } else {
      cur[s.key] ??= {};
      cur = cur[s.key] as Record<string, unknown>;
    }
  }
  return copy as T;
}
