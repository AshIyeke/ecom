import { describe, expect, it } from "vitest";
import { anon } from "./setup";

/** What an anonymous visitor (the public anon key) can and cannot read. */
describe("row-level security for anonymous visitors", () => {
  it("can read the published catalogue and search it", async () => {
    const { count } = await anon.from("products").select("slug", { count: "exact", head: true });
    expect(count).toBeGreaterThan(0);
    const { data: hidden } = await anon.from("products").select("slug").neq("status", "published").limit(1);
    expect(hidden).toEqual([]);
    const { data, error } = await anon.rpc("search_products", { q: "oud", lim: 3 });
    expect(error).toBeNull();
    expect((data as unknown[]).length).toBeGreaterThan(0);
  });

  it("cannot read landed cost", async () => {
    const { error } = await anon.from("variants").select("cost_ngn").limit(1);
    expect(error).not.toBeNull();
  });

  it.each(["orders", "order_lines", "profiles", "payments", "addresses", "returns", "audit_log", "contact_messages", "discount_codes", "notification_outbox"] as const)(
    "sees no rows in %s",
    async (table) => {
      const { data, error } = await anon.from(table).select("*").limit(1);
      expect(error ? [] : data).toEqual([]);
    },
  );

  it("cannot read private settings", async () => {
    const { data } = await anon.from("settings").select("key").eq("key", "staff_alerts");
    expect(data ?? []).toEqual([]);
  });

  const NIL = "00000000-0000-0000-0000-000000000000";
  it.each([
    ["expire_unpaid_orders", {}],
    ["quote_cart", { p_cart_id: NIL }],
    ["mark_order_paid", { p_reference: "x", p_amount_ngn: 1, p_currency: "NGN", p_channel: "card", p_raw: {} }],
    ["transition_order", { p_order_id: NIL, p_to: "paid" }],
    ["place_order", { p_cart_id: NIL, p_contact: {}, p_address: {}, p_delivery: {}, p_payment_method: "card" }],
  ] as const)("is refused %s", async (fn, args) => {
    const { error } = await anon.rpc(fn as "expire_unpaid_orders", args as never);
    // 42501 = permission denied (not merely a wrong argument list)
    expect(error?.code, error?.message).toBe("42501");
  });
});
