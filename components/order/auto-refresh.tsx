"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-renders the server page every few seconds (payment confirmation, transfer status). */
export function AutoRefresh({ seconds = 8, stopAfter = 40 }: { seconds?: number; stopAfter?: number }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      if (n > stopAfter) return window.clearInterval(t);
      router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(t);
  }, [router, seconds, stopAfter]);
  return null;
}
