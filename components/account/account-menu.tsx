"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/actions/auth";

export const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/returns", label: "Returns" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/alerts", label: "Alerts" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/details", label: "Your details" },
] as const;

/** Side menu on desktop, sideways chips on phone; the active item has an ink rule. */
export function AccountMenu() {
  const path = usePathname();
  const active = (href: string) => (href === "/account" ? path === href : path.startsWith(href));
  return (
    <nav aria-label="Your account" className="print:hidden">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
        {ACCOUNT_LINKS.map((l) => (
          <li key={l.href} className="shrink-0">
            <Link
              href={l.href}
              aria-current={active(l.href) ? "page" : undefined}
              className={cn(
                "block whitespace-nowrap text-body transition-colors",
                "border border-line px-4 py-2.5 lg:border-0 lg:border-l-2 lg:border-transparent lg:py-3 lg:pl-4",
                active(l.href) ? "border-ink bg-ink text-on-ink lg:border-ink lg:bg-transparent lg:text-ink lg:font-medium" : "text-soft hover:text-ink",
              )}
            >
              {l.label}
            </Link>
          </li>
        ))}
        <li className="shrink-0 lg:mt-6 lg:border-t lg:border-line lg:pt-4">
          <form action={signOut}>
            <button type="submit" className="whitespace-nowrap border border-line px-4 py-2.5 text-body text-soft hover:text-ink lg:border-0 lg:py-3 lg:pl-4">
              Sign out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
