import { describe, expect, it } from "vitest";
import { addressSnapshot, checkoutSchema, normalisePhone } from "@/lib/domain/checkout";

describe("normalisePhone", () => {
  it.each([
    ["0803 123 4567", "+2348031234567"],
    ["803 123 4567", "+2348031234567"],
    ["+234 803 123 4567", "+2348031234567"],
    ["2348031234567", "+2348031234567"],
    ["(0803) 123-4567", "+2348031234567"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("%s → %s", (raw, want) => expect(normalisePhone(raw)).toBe(want));

  it.each(["", "12345", "0803 123 456", "abc"])("rejects %j", (raw) => expect(normalisePhone(raw)).toBeNull());
});

const base = {
  email: " Ada@Example.com ",
  phone: "0803 123 4567",
  first_name: "Ada",
  last_name: "Okeke",
  delivery: "same-day",
  street: "12 Admiralty Way",
  area: "Lekki Phase 1",
  state: "Lagos",
  payment: "card",
} as const;

const issues = (input: object) => {
  const r = checkoutSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("checkoutSchema", () => {
  it("accepts a Lagos same-day order and tidies email and phone", () => {
    const r = checkoutSchema.parse(base);
    expect(r.email).toBe("ada@example.com");
    expect(r.phone).toBe("+2348031234567");
    expect(r.marketing).toBe(false);
  });

  it("needs a street, area and state for delivery", () => {
    expect(issues({ ...base, street: undefined, area: undefined, state: undefined })).toEqual(["street", "state", "area"]);
  });

  it("keeps same-day and next-day to Lagos", () => {
    expect(issues({ ...base, state: "Ogun" })).toEqual(["state"]);
    expect(issues({ ...base, delivery: "next-day", state: "Ogun" })).toEqual(["state"]);
    expect(issues({ ...base, delivery: "nationwide", state: "Ogun" })).toEqual([]);
  });

  it("needs no address for atelier pickup", () => {
    expect(issues({ ...base, delivery: "pickup", street: undefined, area: undefined, state: undefined })).toEqual([]);
  });

  it("needs a country other than Nigeria for worldwide", () => {
    expect(issues({ ...base, delivery: "worldwide", country: "Nigeria" })).toEqual(["country"]);
    expect(issues({ ...base, delivery: "worldwide", country: "Ghana", state: undefined, area: undefined })).toEqual([]);
  });

  it("rejects a bad phone and an unknown payment method", () => {
    expect(issues({ ...base, phone: "123" })).toEqual(["phone"]);
    expect(issues({ ...base, payment: "pay_later" })).toEqual(["payment"]);
  });
});

describe("addressSnapshot", () => {
  it("is null for pickup", () => {
    expect(addressSnapshot(checkoutSchema.parse({ ...base, delivery: "pickup" }))).toBeNull();
  });
  it("records Nigeria and the zone for local delivery", () => {
    expect(addressSnapshot(checkoutSchema.parse(base))).toMatchObject({ name: "Ada Okeke", country: "Nigeria", state: "Lagos", zone: "same-day", landmark: null });
  });
  it("drops the state for worldwide", () => {
    expect(addressSnapshot(checkoutSchema.parse({ ...base, delivery: "worldwide", country: "Ghana" }))).toMatchObject({ state: null, country: "Ghana" });
  });
});
