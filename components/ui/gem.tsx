import { cn } from "@/lib/utils";

/** Family gem: the 12 × 9.6 diamond from the design (Figma "Gem"), in the family colour. */
export function Gem({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-[6.4px] w-2 shrink-0 [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]", className)}
      style={{ backgroundColor: color }}
    />
  );
}
