"use client";

import { usePathname } from "next/navigation";

/** Hides the shop header and footer on pages with their own frame (checkout has a slim header, Figma 197:430). */
export function ShopChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/checkout" || path.startsWith("/checkout/")) return null;
  return <div className="contents print:hidden">{children}</div>;
}
