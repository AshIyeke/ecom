"use client";

import { usePathname } from "next/navigation";

/** Hides the shop header and footer on pages with their own frame (the checkout form has a slim header, Figma 197:430; the transfer page keeps the shop frame, 577:5404). */
export function ShopChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/checkout") return null;
  return <div className="contents print:hidden">{children}</div>;
}
