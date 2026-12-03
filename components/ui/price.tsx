import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Price in SemiBold tabular figures; sale prices in berry with the old price struck. */
export function Price({
  value,
  was,
  from = false,
  className,
}: {
  value: number | null | undefined;
  was?: number | null;
  from?: boolean;
  className?: string;
}) {
  if (value === null || value === undefined) return null;
  const onSale = was !== undefined && was !== null && was > value;
  return (
    <span className={cn("text-price inline-flex items-baseline gap-2", className)}>
      {from && <span className="font-normal text-soft">From</span>}
      <span className={onSale ? "text-berry" : undefined}>{naira(value)}</span>
      {onSale && (
        <s className="font-normal text-soft">
          <span className="sr-only">was </span>
          {naira(was)}
        </s>
      )}
    </span>
  );
}
