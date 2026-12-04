import { describe, expect, it } from "vitest";
import { admin } from "./setup";
import { canMove, type OrderStatus } from "@/lib/domain/order-status";

const ALL: OrderStatus[] = ["awaiting_payment", "paid", "packed", "with_rider", "ready_to_collect", "delivered", "return_requested", "returned", "refunded", "cancelled"];

describe("order status machine", () => {
  it("canMove() in the app matches order_transition_allowed() in SQL for every pair", async () => {
    const mismatches: string[] = [];
    await Promise.all(
      ALL.flatMap((from) =>
        ALL.map(async (to) => {
          const { data, error } = await admin.rpc("order_transition_allowed", { p_from: from, p_to: to });
          if (error) throw error;
          if (data !== canMove(from, to)) mismatches.push(`${from} → ${to}: sql ${data}, app ${canMove(from, to)}`);
        }),
      ),
    );
    expect(mismatches).toEqual([]);
  });
});
