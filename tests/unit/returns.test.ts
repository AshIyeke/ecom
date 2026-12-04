import { describe, expect, it } from "vitest";
import { allowedKinds, refundFor, returnableLines, returnWindow } from "@/lib/domain/returns";

const rules = { window_days: 14, damage_report_hours: 48 };
const delivered = "2026-12-01T12:00:00Z";
const at = (iso: string) => new Date(iso);

describe("returnWindow", () => {
  it("is closed until delivery", () => {
    const w = returnWindow({ status: "with_rider", deliveredAt: null }, rules);
    expect(w.canReturn).toBe(false);
    expect(w.reason).toMatch(/once the order is delivered/);
  });

  it("says when a return is already open", () => {
    expect(returnWindow({ status: "return_requested", deliveredAt: delivered }, rules).reason).toMatch(/already a return/);
  });

  it("opens both windows on delivery", () => {
    const w = returnWindow({ status: "delivered", deliveredAt: delivered }, rules, at("2026-12-02T12:00:00Z"));
    expect(w).toMatchObject({ canReturn: true, changeOfMindOpen: true, faultOpen: true });
    expect(allowedKinds(w)).toEqual(["change_of_mind", "damaged", "leaking", "wrong_item", "counterfeit_concern", "other"]);
  });

  it("closes the fault window after 48 hours, change of mind after 14 days", () => {
    const day3 = returnWindow({ status: "delivered", deliveredAt: delivered }, rules, at("2026-12-03T12:00:01Z"));
    expect(day3).toMatchObject({ faultOpen: false, changeOfMindOpen: true });
    expect(allowedKinds(day3)).toEqual(["change_of_mind", "counterfeit_concern", "other"]);

    const edge = returnWindow({ status: "delivered", deliveredAt: delivered }, rules, at("2026-12-15T12:00:00Z"));
    expect(edge.changeOfMindOpen).toBe(true);

    const late = returnWindow({ status: "delivered", deliveredAt: delivered }, rules, at("2026-12-15T12:00:01Z"));
    expect(late.canReturn).toBe(false);
    expect(late.reason).toBe("The 14-day return window for this order has closed.");
    expect(allowedKinds(late)).toEqual([]);
  });

  it("follows the settings, not fixed numbers", () => {
    const w = returnWindow({ status: "delivered", deliveredAt: delivered }, { window_days: 7, damage_report_hours: 24 }, at("2026-12-09T12:00:00Z"));
    expect(w.canReturn).toBe(false);
  });
});

describe("returnableLines and refundFor", () => {
  const lines = [
    { id: "set", parentId: null, qty: 1, lineTotal: 136_800, isFreeSample: false },
    { id: "set-mist", parentId: "set", qty: 1, lineTotal: 0, isFreeSample: false },
    { id: "bottle", parentId: null, qty: 2, lineTotal: 200_000, isFreeSample: false },
    { id: "sample", parentId: null, qty: 2, lineTotal: 0, isFreeSample: true },
  ];

  it("offers top-level paid lines only (a set returns as one)", () => {
    expect(returnableLines(lines).map((l) => l.id)).toEqual(["set", "bottle"]);
  });

  it("refunds per unit, less the pickup fee", () => {
    expect(refundFor(lines, [{ lineId: "bottle", qty: 1 }], 0)).toBe(100_000);
    expect(refundFor(lines, [{ lineId: "bottle", qty: 1 }, { lineId: "set", qty: 1 }], 2_000)).toBe(234_800);
  });

  it("caps quantity at what was bought and ignores unknown lines", () => {
    expect(refundFor(lines, [{ lineId: "bottle", qty: 5 }, { lineId: "nope", qty: 1 }, { lineId: "set", qty: 0 }], 0)).toBe(200_000);
  });

  it("never goes below zero", () => {
    expect(refundFor(lines, [], 2_000)).toBe(0);
  });
});
