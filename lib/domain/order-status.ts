import type { Database } from "@/types/database";

export type OrderStatus = Database["public"]["Enums"]["order_status"];

/** Mirrors public.order_transition_allowed(): the database has the last word. */
const ALLOWED: [OrderStatus, OrderStatus][] = [
  ["awaiting_payment", "paid"],
  ["awaiting_payment", "cancelled"],
  ["paid", "packed"],
  ["paid", "cancelled"],
  ["packed", "with_rider"],
  ["packed", "ready_to_collect"],
  ["with_rider", "delivered"],
  ["with_rider", "packed"],
  ["ready_to_collect", "delivered"],
  ["delivered", "return_requested"],
  ["return_requested", "delivered"],
  ["return_requested", "returned"],
  ["returned", "refunded"],
  ["cancelled", "refunded"],
];

export function canMove(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED.some(([f, t]) => f === from && t === to);
}

export type StaffMove = { to: OrderStatus; label: string; tone: "primary" | "secondary" | "danger"; needsNote?: boolean };

/**
 * The buttons staff see on an order. Paid comes only from Paystack (webhook or verify);
 * returns move from the returns screen, so neither is offered here.
 */
export function staffMoves(status: OrderStatus, method: string): StaffMove[] {
  switch (status) {
    case "awaiting_payment":
      return [{ to: "cancelled", label: "Cancel order", tone: "danger", needsNote: true }];
    case "paid":
      return [
        { to: "packed", label: "Mark packed", tone: "primary" },
        { to: "cancelled", label: "Cancel and refund", tone: "danger", needsNote: true },
      ];
    case "packed":
      return method === "pickup"
        ? [{ to: "ready_to_collect", label: "Ready to collect", tone: "primary" }]
        : [{ to: "with_rider", label: "Hand to rider", tone: "primary" }];
    case "with_rider":
      return [
        { to: "delivered", label: "Mark delivered", tone: "primary" },
        { to: "packed", label: "Delivery failed", tone: "secondary", needsNote: true },
      ];
    case "ready_to_collect":
      return [{ to: "delivered", label: "Collected", tone: "primary" }];
    case "cancelled":
      return [];
    default:
      return [];
  }
}

/** Status tabs on the orders list, in working order. */
export const ORDER_TABS: { key: string; label: string; statuses: OrderStatus[] | null }[] = [
  { key: "to-pack", label: "To pack", statuses: ["paid"] },
  { key: "to-send", label: "To send", statuses: ["packed"] },
  { key: "out", label: "Out", statuses: ["with_rider", "ready_to_collect"] },
  { key: "awaiting", label: "Awaiting payment", statuses: ["awaiting_payment"] },
  { key: "done", label: "Delivered", statuses: ["delivered"] },
  { key: "returns", label: "Returns", statuses: ["return_requested", "returned", "refunded"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { key: "all", label: "All", statuses: null },
];
