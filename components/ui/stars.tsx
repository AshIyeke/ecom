import { cn } from "@/lib/utils";

export function Stars({ value, count, className }: { value: number | null; count?: number; className?: string }) {
  if (value === null) return null;
  const full = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-meta", className)}>
      <span aria-hidden className="tracking-[0.1em]">
        {"★".repeat(full)}
        <span className="text-line">{"★".repeat(5 - full)}</span>
      </span>
      <span className="sr-only">{value.toFixed(1)} out of 5</span>
      {count !== undefined && <span className="text-soft">({count})</span>}
    </span>
  );
}
