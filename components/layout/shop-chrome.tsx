"use client";

import { usePathname } from "next/navigation";

/** Hides the shop header and footer on pages with their own frame (the checkout form and the pay-by-link page have a slim header, Figma 197:430 / 441:87; the transfer page keeps the shop frame, 577:5404). */
export function ShopChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/checkout" || path.startsWith("/pay/")) return null;
  return <div className="contents print:hidden">{children}</div>;
}
