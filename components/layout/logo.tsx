import Link from "next/link";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Wordmark (Figma Logo/Wordmark 3:17): Cormorant Garamond caps, 24% tracking,
 * italic ampersand in the accent. `size` = [phone, desktop] in px.
 */
export function Logo({ className, onInk = false, size }: { className?: string; onInk?: boolean; size?: [number, number] }) {
  const style = size ? ({ "--logo-size": `${size[0]}px`, "--logo-size-lg": `${size[1]}px` } as CSSProperties) : undefined;
  return (
    <Link href="/" aria-label="Oud & Origin, home" className={cn("text-logo whitespace-nowrap", onInk ? "text-on-ink" : "text-ink", className)} style={style}>
      OUD <span className={cn("italic", !onInk && "text-[#22315c]")}>&amp;</span> ORIGIN
    </Link>
  );
}
