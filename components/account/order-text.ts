import type { OrderStatus } from "@/lib/data/orders";
import type { OrderSummary } from "@/lib/data/account";
import type { ShopSettings } from "@/lib/data/settings";
import { friendlyTime } from "@/lib/format";

export const IN_PROGRESS: OrderStatus[] = ["awaiting_payment", "paid", "packed", "with_rider", "ready_to_collect"];
export const RETURNS: OrderStatus[] = ["return_requested", "returned", "refunded"];

/** Short status for lists and tables. */
export const LIST_STATUS: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  packed: "Packed",
  with_rider: "With rider",
  ready_to_collect: "Ready to collect",
  delivered: "Delivered",
  return_requested: "Return requested",
  returned: "Returned",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

/** Order card headline (Figma 213:788). */
export const CARD_STATUS: Record<OrderStatus, string> = { ...LIST_STATUS, with_rider: "With your rider" };

/**
 * Item names for a list: a stored set "A + B (set, 10% off)" reads "A and B, layering set";
 * other lines are joined with commas.
 */
export function itemsText(names: string[]): string {
  return names
    .map((n) => {
      const set = n.match(/^(.*?)\s*\(set, \d+% off\)$/);
      if (set) return `${set[1].split(" + ").join(" and ")}, layering set`;
      return n.replace(/\s*\([^)]*\)$/, "");
    })
    .join(", ");
}

/** The line under a card's status: "Arriving today, 5 pm to 9 pm", "Delivered 14 Nov, 7:10 pm"… */
export function orderNote(o: OrderSummary, settings: ShopSettings): string {
  const method = settings.delivery.methods.find((m) => m.id === o.deliveryMethod);
  const far = o.deliveryMethod === "nationwide" || o.deliveryMethod === "worldwide";
  const slot = method?.window ?? o.deliveryWindow;
  const lower = (t: string) => t.replace(/^(Today|Yesterday)/, (m) => m.toLowerCase());
  switch (o.status) {
    case "awaiting_payment": return "Waiting for your payment";
    case "paid": return "We're packing it";
    case "packed": return o.deliveryMethod === "pickup" ? "Packed. We message you when it is ready" : "Packed, going out next";
    case "with_rider": return far ? `On its way${method?.days ? `, usually ${method.days}` : ""}` : `Arriving today${slot ? `, ${slot}` : ""}`;
    case "ready_to_collect": return "Ready at the atelier";
    case "delivered": return o.deliveredAt ? `Delivered ${lower(friendlyTime(o.deliveredAt))}` : "Delivered";
    case "return_requested": return "We review it within a working day";
    case "returned": return "Back with us, refund on its way";
    case "refunded": return "Refunded";
    case "cancelled": return o.cancelReason ?? "Cancelled";
  }
}
