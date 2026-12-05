import { createHmac } from "node:crypto";
import { TOPIC_IDS, topicsOn } from "@/lib/newsletter-topics";
import { beforeAll, describe, expect, it } from "vitest";
import { naira, sizeLabel } from "@/lib/format";
import { getAt, SETTING_GROUPS, setAt } from "@/lib/admin/settings-fields";

beforeAll(() => {
  process.env.PAYSTACK_SECRET_KEY = "sk_test_unit";
  process.env.ORDER_LINK_SECRET = "unit-secret";
});

describe("naira", () => {
  it("formats whole naira with no space", () => {
    expect(naira(204_200)).toBe("₦204,200");
    expect(naira(-3_500)).toBe("-₦3,500");
    expect(naira(0)).toBe("₦0");
    expect(naira(null)).toBe("");
  });
  it("labels sizes", () => {
    expect(sizeLabel(50)).toBe("50 ml");
    expect(sizeLabel(2, true)).toBe("2 ml sample");
    expect(sizeLabel(null)).toBe("");
  });
});

describe("Paystack webhook signature", () => {
  it("accepts Paystack's HMAC and refuses anything else", async () => {
    const { verifyWebhookSignature } = await import("@/lib/payments/paystack");
    const body = JSON.stringify({ event: "charge.success", data: { reference: "OO-10600-1" } });
    const good = createHmac("sha512", "sk_test_unit").update(body).digest("hex");
    expect(verifyWebhookSignature(body, good)).toBe(true);
    expect(verifyWebhookSignature(body + " ", good)).toBe(false);
    expect(verifyWebhookSignature(body, "0".repeat(128))).toBe(false);
    expect(verifyWebhookSignature(body, null)).toBe(false);
  });
});

describe("guest order links", () => {
  it("only accepts the token made for that order", async () => {
    const { checkOrderToken, orderToken } = await import("@/lib/order-link");
    const t = orderToken("OO-10482");
    expect(checkOrderToken("OO-10482", t)).toBe(true);
    expect(checkOrderToken("OO-10483", t)).toBe(false);
    expect(checkOrderToken("OO-10482", null)).toBe(false);
    expect(checkOrderToken("OO-10482", t.slice(1))).toBe(false);
  });
});

describe("settings paths", () => {
  const delivery = { same_day_cutoff: "14:00", methods: [{ id: "same-day", fee_ngn: 3500 }, { id: "pickup", where: "Ikoyi" }] };

  it("reads and writes array items by id without touching the rest", () => {
    expect(getAt(delivery, "methods[same-day].fee_ngn")).toBe(3500);
    const next = setAt(delivery, "methods[same-day].fee_ngn", 4000);
    expect(next).not.toBe(false);
    expect(getAt(next, "methods[same-day].fee_ngn")).toBe(4000);
    expect(getAt(next, "methods[pickup].where")).toBe("Ikoyi");
    expect(delivery.methods[0].fee_ngn).toBe(3500); // original untouched
  });

  it("refuses a path whose array item has gone", () => {
    expect(setAt(delivery, "methods[worldwide].fee_ngn", 1)).toBe(false);
  });

  it("creates missing objects for plain paths", () => {
    expect(getAt(setAt({}, "hours.sat", "11:00-18:00"), "hours.sat")).toBe("11:00-18:00");
  });

  it("gives every settings field a unique path within its group", () => {
    for (const g of SETTING_GROUPS) expect(new Set(g.fields.map((f) => f.path)).size).toBe(g.fields.length);
  });
});

describe("newsletter topicsOn", () => {
  it("treats no saved topics as every topic and drops unknown ones", () => {
    expect(topicsOn([])).toEqual(TOPIC_IDS);
    expect(topicsOn(null)).toEqual(TOPIC_IDS);
    expect(topicsOn(["offers", "nope"])).toEqual(["offers"]);
  });
});
