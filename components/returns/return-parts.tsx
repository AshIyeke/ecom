import { cn } from "@/lib/utils";
import { dateTime } from "@/lib/format";
import type { ReturnStatus, ReturnView } from "@/lib/data/returns";

export const RETURN_LABEL: Record<ReturnStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  declined: "Declined",
  received: "Checked",
  refunded: "Refunded",
  written_off: "Closed",
};
const STEPS: ReturnStatus[] = ["requested", "approved", "received", "refunded"];

export function ReturnBadge({ status }: { status: ReturnStatus }) {
  const tone = status === "declined" ? "border-berry text-berry" : status === "refunded" ? "border-sage text-sage" : "border-ink text-ink";
  return <span className={cn("inline-flex h-7 items-center border px-2.5 text-meta", tone)}>{RETURN_LABEL[status]}</span>;
}

/** Requested → approved → checked → refunded, as in the designs. */
export function ReturnTimeline({ ret }: { ret: ReturnView }) {
  if (ret.status === "declined") return null;
  const current = STEPS.indexOf(ret.status === "written_off" ? "refunded" : ret.status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((s, i) => {
        const done = i <= current;
        const at = [...ret.events].reverse().find((e) => e.to === s)?.at;
        return (
          <li key={s} className="flex flex-col gap-2">
            <span aria-hidden className={cn("h-0.5", done ? "bg-ink" : "bg-line")} />
            <span className={cn("text-meta", done ? "text-ink" : "text-soft")}>
              {RETURN_LABEL[s]}
              {done && i === current && <span className="sr-only"> (current step)</span>}
            </span>
            {at && done && <span className="tabular text-meta font-normal text-soft">{dateTime(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
