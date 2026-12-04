"use client";

import { cn } from "@/lib/utils";

/** Reopens the cookie banner (it listens for `oo:cookies`). */
export function CookieChoicesButton({ className, children = "Choose cookies" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("oo:cookies"))} className={cn("flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]", className)}>
      {children}
    </button>
  );
}
