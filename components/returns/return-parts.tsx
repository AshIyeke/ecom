import { cn } from "@/lib/utils";
import { naira, shortDate } from "@/lib/format";
import type { ReturnStatus, ReturnView } from "@/lib/data/returns";

export const RETURN_LABEL: Record<ReturnStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  declined: "Declined",
  received: "Checked",
  refunded: "Refunded",
  written_off: "Closed",
};

export const RETURN_OPEN: ReturnStatus[] = ["requested", "approved", "received"];
export const REFUND_TO: Record<string, string> = { card: "your card", original_method: "the way you paid", bank_transfer: "your bank account", store_credit: "store credit" };

/** "Smoked Agarwood | 07, 50 ml" for each item, joined with "and". */
export function returnItemsText(ret: Pick<ReturnView, "lines">): string {
  const names = ret.lines.map((l) => `${l.qty > 1 ? `${l.qty} × ` : ""}${l.name.replace(/\s*\(set[^)]*\)\s*$/i, "")}${l.sizeMl ? `, ${l.sizeMl} ml` : ""}`);
  return names.length > 1 ? `${names.slice(0, -1).join("; ")} and ${names.at(-1)}` : (names[0] ?? "");
}

/** Short status line for cards ("Approved, bring it in") and the note under it. */
export function returnCardText(ret: ReturnView): [string, string] {
  const due = ret.dropOffBy ? new Date(ret.dropOffBy).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Lagos" }) : null;
  switch (ret.status) {
    case "requested":
      return ["Request received", "We reply within a working day."];
    case "approved":
      return ret.method === "atelier"
        ? ["Approved, bring it in", `Drop it at the atelier${due ? ` by ${due}` : ""}`]
        : ["Approved, rider pickup", ret.pickupAt ? `A rider collects it ${shortDate(ret.pickupAt)}` : "We message you to agree a time."];
    case "received":
      return ["Checking it", "We have it and refund once the seal is checked."];
    case "refunded":
      return ["Refunded", ret.refund != null ? `${naira(ret.refund)} to ${REFUND_TO[ret.refundTo] ?? ret.refundTo}` : "Your refund is on its way."];
    case "declined":
      return ["Declined", ret.decisionNote ?? "We can't take this one back."];
    case "written_off":
      return ["Closed", ret.decisionNote ?? "This return is closed."];
  }
}

export function ReturnBadge({ status }: { status: ReturnStatus }) {
  const tone = status === "declined" ? "border-berry text-berry" : status === "refunded" ? "border-sage text-sage" : "border-ink text-ink";
  return <span className={cn("inline-flex h-7 items-center border px-2.5 text-meta", tone)}>{RETURN_LABEL[status]}</span>;
}
