import { describe, expect, it } from "vitest";
import { canMove, ORDER_TABS, staffMoves, type OrderStatus } from "@/lib/domain/order-status";

const ALL: OrderStatus[] = ["awaiting_payment", "paid", "packed", "with_rider", "ready_to_collect", "delivered", "return_requested", "returned", "refunded", "cancelled"];

describe("canMove", () => {
  it("follows the happy paths", () => {
    expect(canMove("awaiting_payment", "paid")).toBe(true);
    expect(canMove("paid", "packed")).toBe(true);
    expect(canMove("packed", "with_rider")).toBe(true);
    expect(canMove("with_rider", "delivered")).toBe(true);
    expect(canMove("packed", "ready_to_collect")).toBe(true);
    expect(canMove("ready_to_collect", "delivered")).toBe(true);
  });

  it("only cancels before packing", () => {
    expect(canMove("paid", "cancelled")).toBe(true);
    expect(canMove("packed", "cancelled")).toBe(false);
    expect(canMove("with_rider", "cancelled")).toBe(false);
  });

  it("never skips payment or goes back from refunded", () => {
    expect(canMove("awaiting_payment", "packed")).toBe(false);
    for (const to of ALL) expect(canMove("refunded", to)).toBe(false);
  });
});

describe("staffMoves", () => {
  it("only offers moves the status machine allows", () => {
    for (const s of ALL) for (const method of ["same-day", "pickup"]) for (const m of staffMoves(s, method)) expect(canMove(s, m.to), `${s} → ${m.to}`).toBe(true);
  });

  it("never offers 'paid' (only Paystack marks an order paid)", () => {
    for (const s of ALL) expect(staffMoves(s, "same-day").some((m) => m.to === "paid")).toBe(false);
  });

  it("sends pickups to ready-to-collect and deliveries to a rider", () => {
    expect(staffMoves("packed", "pickup").map((m) => m.to)).toEqual(["ready_to_collect"]);
    expect(staffMoves("packed", "same-day").map((m) => m.to)).toEqual(["with_rider"]);
  });

  it("asks for a note before cancelling or recording a failed delivery", () => {
    expect(staffMoves("paid", "same-day").find((m) => m.to === "cancelled")?.needsNote).toBe(true);
    expect(staffMoves("with_rider", "same-day").find((m) => m.to === "packed")?.needsNote).toBe(true);
  });
});

describe("ORDER_TABS", () => {
  it("puts every status in exactly one working tab", () => {
    const working = ORDER_TABS.filter((t) => t.statuses).flatMap((t) => t.statuses!);
    expect([...working].sort()).toEqual([...ALL].sort());
  });
});
