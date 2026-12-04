import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin } from "./setup";

/**
 * Rebuilds Ada's OO-10482 bag (the layering set Kayali Vanilla | 28 + Smoked Agarwood | 07,
 * two free samples, same-day delivery) and checks quote_cart prices it as the designs do:
 * ₦200,700 goods, ₦3,500 delivery, ₦204,200 total, ₦14,247 VAT included.
 */
const carts: string[] = [];
afterAll(async () => {
  if (carts.length) await admin.from("carts").delete().in("id", carts);
});

async function cartWith(lines: { bundle_id?: string; bundle_variant_ids?: string[]; variant_id?: string; qty: number }[], extra: { free_samples?: string[]; discount_code?: string } = {}) {
  const { data: cart, error } = await admin.from("carts").insert({ guest_token: `test-${randomUUID()}`, ...extra }).select("id").single();
  if (error) throw error;
  carts.push(cart.id);
  if (lines.length) {
    const { error: e } = await admin.from("cart_lines").insert(lines.map((l) => ({ cart_id: cart.id, ...l })));
    if (e) throw e;
  }
  return cart.id;
}

type Quote = { goods_ngn?: number; subtotal_ngn?: number; discount_ngn: number; delivery_fee_ngn: number; total_ngn: number; vat_included_ngn: number; problems?: unknown[] };

describe("quote_cart", () => {
  it("prices OO-10482 to the naira", async () => {
    const { data: order } = await admin.from("orders").select("id, free_samples").eq("number", "OO-10482").single();
    const { data: setLine } = await admin.from("order_lines").select("bundle_id").eq("order_id", order!.id).not("bundle_id", "is", null).single();
    const { data: items } = await admin.from("bundle_items").select("variant_id, role, sort").eq("bundle_id", setLine!.bundle_id!).in("role", ["mist", "perfume"]).order("sort");
    const { data: samples } = await admin.from("order_lines").select("variant_id").eq("order_id", order!.id).eq("is_free_sample", true);

    const cartId = await cartWith(
      [{ bundle_id: setLine!.bundle_id!, bundle_variant_ids: items!.map((i) => i.variant_id), qty: 1 }],
      { free_samples: samples!.map((s) => s.variant_id!) },
    );
    const { data, error } = await admin.rpc("quote_cart", { p_cart_id: cartId, p_delivery_method: "same-day" });
    expect(error).toBeNull();
    const q = data as unknown as Quote;
    expect(q.problems ?? []).toEqual([]);
    expect(q.subtotal_ngn ?? q.goods_ngn).toBe(200_700);
    expect(q.delivery_fee_ngn).toBe(3_500);
    expect(q.total_ngn).toBe(204_200);
    expect(q.vat_included_ngn).toBe(14_247);
  });

  it("charges nothing for atelier pickup", async () => {
    const { data: v } = await admin.from("variants").select("id, price_ngn, sale_price_ngn").eq("status", "published").gt("price_ngn", 0).is("sale_price_ngn", null).eq("is_sample", false).limit(1).single();
    const cartId = await cartWith([{ variant_id: v!.id, qty: 2 }]);
    const { data } = await admin.rpc("quote_cart", { p_cart_id: cartId, p_delivery_method: "pickup" });
    const q = data as unknown as Quote;
    expect(q.delivery_fee_ngn).toBe(0);
    expect(q.total_ngn).toBe(v!.price_ngn * 2);
  });

  it("refuses an unknown discount code without changing the total", async () => {
    const { data: v } = await admin.from("variants").select("id, price_ngn").eq("status", "published").gt("price_ngn", 0).is("sale_price_ngn", null).eq("is_sample", false).limit(1).single();
    const cartId = await cartWith([{ variant_id: v!.id, qty: 1 }], { discount_code: "NO-SUCH-CODE-XYZ" });
    const { data } = await admin.rpc("quote_cart", { p_cart_id: cartId, p_delivery_method: "pickup" });
    const q = data as unknown as Quote;
    expect(q.discount_ngn).toBe(0);
    expect(q.total_ngn).toBe(v!.price_ngn);
  });
});
