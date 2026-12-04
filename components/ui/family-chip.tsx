import { cn } from "@/lib/utils";
import { Gem } from "./gem";

/** Gem dot in the family colour plus the family name (cards, filters). */
export function FamilyChip({
  name,
  gem,
  className,
  onPhoto = false,
}: {
  name: string;
  gem: string;
  className?: string;
  onPhoto?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-2 px-2.5 text-meta",
        onPhoto ? "bg-canvas/90 text-ink" : "border border-line bg-canvas text-ink",
        className,
      )}
    >
      <Gem color={gem} />
      {name}
    </span>
  );
}
