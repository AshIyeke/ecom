/**
 * Return rules (pure, shared by the form, the order page and tests). The same
 * checks run again in SQL (request_return), which is the one that counts.
 *
 * - Change of mind: sealed bottles, within `window_days` of delivery.
 * - Something wrong (damaged, leaking, wrong item): tell us within
 *   `damage_report_hours` of delivery, opened or not, with photos.
 */
export type ReturnKind = "change_of_mind" | "damaged" | "leaking" | "wrong_item" | "counterfeit_concern" | "other";
export type ReturnRules = { window_days: number; damage_report_hours: number };

export const FAULT_KINDS: ReturnKind[] = ["damaged", "leaking", "wrong_item"];
export const PHOTO_KINDS: ReturnKind[] = ["damaged", "leaking"];

export const KIND_LABEL: Record<ReturnKind, string> = {
  change_of_mind: "I changed my mind",
  damaged: "It arrived damaged",
  leaking: "It's leaking",
  wrong_item: "You sent the wrong item",
  counterfeit_concern: "I'm worried it isn't genuine",
  other: "Something else",
};

export type ReturnWindow = {
  canReturn: boolean;
  changeOfMindUntil: Date | null;
  faultUntil: Date | null;
  changeOfMindOpen: boolean;
  faultOpen: boolean;
  reason?: string;
};

export function returnWindow(order: { status: string; deliveredAt: string | null }, rules: ReturnRules, now = new Date()): ReturnWindow {
  if (order.status !== "delivered" || !order.deliveredAt) {
    return {
      canReturn: false,
      changeOfMindUntil: null,
      faultUntil: null,
      changeOfMindOpen: false,
      faultOpen: false,
      reason: order.status === "return_requested" ? "There's already a return open for this order." : "Returns open once the order is delivered.",
    };
  }
  const delivered = new Date(order.deliveredAt);
  const changeOfMindUntil = new Date(delivered.getTime() + rules.window_days * 86_400_000);
  const faultUntil = new Date(delivered.getTime() + rules.damage_report_hours * 3_600_000);
  const changeOfMindOpen = now <= changeOfMindUntil;
  const faultOpen = now <= faultUntil;
  return {
    canReturn: changeOfMindOpen || faultOpen,
    changeOfMindUntil,
    faultUntil,
    changeOfMindOpen,
    faultOpen,
    reason: changeOfMindOpen || faultOpen ? undefined : `The ${rules.window_days}-day return window for this order has closed.`,
  };
}

/** Which reasons can be chosen now. Counterfeit concerns are always heard. */
export function allowedKinds(w: ReturnWindow): ReturnKind[] {
  const out: ReturnKind[] = [];
  if (w.changeOfMindOpen) out.push("change_of_mind");
  if (w.faultOpen) out.push(...FAULT_KINDS);
  if (w.canReturn) out.push("counterfeit_concern", "other");
  return out;
}

type Line = { id: string; parentId: string | null; qty: number; lineTotal: number; isFreeSample: boolean };

/** Lines a shopper can send back: paid, top-level lines (a set returns as one). */
export function returnableLines<T extends Line>(lines: T[]): T[] {
  return lines.filter((l) => !l.parentId && !l.isFreeSample && l.lineTotal > 0);
}

/** Refund for the chosen lines, less the pickup fee. Delivery is not refunded. */
export function refundFor(lines: Line[], picks: { lineId: string; qty: number }[], methodFee: number): number {
  let sum = 0;
  for (const p of picks) {
    const l = lines.find((x) => x.id === p.lineId);
    if (!l || p.qty < 1) continue;
    sum += Math.round((l.lineTotal * Math.min(p.qty, l.qty)) / l.qty);
  }
  return Math.max(0, sum - methodFee);
}
