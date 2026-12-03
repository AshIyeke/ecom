import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark: Cormorant Garamond caps, 24% tracking, italic ampersand. */
export function Logo({ className, onInk = false }: { className?: string; onInk?: boolean }) {
  return (
    <Link href="/" aria-label="Oud & Origin, home" className={cn("text-logo whitespace-nowrap", onInk ? "text-on-ink" : "text-ink", className)}>
      OUD <span className="italic">&amp;</span> ORIGIN
    </Link>
  );
}
