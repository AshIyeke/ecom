"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/actions/auth";

export const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", short: "Overview" },
  { href: "/account/orders", label: "Orders", short: "Orders" },
  { href: "/account/returns", label: "Returns", short: "Returns" },
  { href: "/account/wishlist", label: "Wishlist", short: "Wishlist" },
  { href: "/account/addresses", label: "Addresses", short: "Addresses" },
  { href: "/account/details", label: "Your details", short: "Details" },
  { href: "/account/alerts", label: "Alerts", short: "Alerts" },
] as const;

export type MenuCounts = Partial<Record<(typeof ACCOUNT_LINKS)[number]["href"], number>>;

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/account" ? path === href : path.startsWith(href));
}

/**
 * Account menu, desktop (Figma 208:548): "My account", items in caps with counts, the active one on
 * panel with a 2 px ink rule, then Sign out. On the phone the overview shows `AccountChips` and the
 * other pages `AccountBack` instead.
 */
export function AccountMenu({ counts = {} }: { counts?: MenuCounts }) {
  const active = useActive();
  return (
    <nav aria-label="Your account" className="flex flex-col print:hidden max-lg:hidden">
      <p className="pb-5 text-[11px] font-medium tracking-[0.05em] text-soft uppercase">My account</p>
      <ul className="flex flex-col">
        {ACCOUNT_LINKS.map((l) => {
          const on = active(l.href);
          const n = counts[l.href];
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between py-3.5 text-[14px] tracking-[0.03em] uppercase transition-colors",
                  on ? "border-l-2 border-ink bg-panel pl-3.5 font-medium" : "border-b border-line hover:text-soft",
                )}
              >
                {l.label}
                {!!n && <span className="pr-3 text-[13px] tracking-normal text-soft normal-case">{n}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <form action={signOut} className="pt-6">
        <button type="submit" className="text-[12px] font-medium tracking-[0.04em] text-soft uppercase underline underline-offset-2 hover:text-ink">
          Sign out
        </button>
      </form>
    </nav>
  );
}

/** Phone overview (Figma 209:557): the menu as chips that scroll sideways; the current one in ink. */
export function AccountChips() {
  const active = useActive();
  return (
    <nav aria-label="Your account" className="lg:hidden">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {ACCOUNT_LINKS.map((l) => {
          const on = active(l.href);
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center border px-3.5 text-[12px] font-medium tracking-[0.03em] whitespace-nowrap uppercase",
                  on ? "border-ink bg-ink text-on-ink" : "border-ink",
                )}
              >
                {l.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phone, the account's own pages (Figma 215:594): "← My account". Deeper pages carry their own back link. */
export function AccountBack() {
  const path = usePathname();
  if (path.split("/").filter(Boolean).length !== 2) return null;
  return (
    <Link href="/account" className="mb-2 inline-flex text-[11px] font-medium tracking-[0.05em] text-soft uppercase hover:text-ink lg:hidden print:hidden">
      ← My account
    </Link>
  );
}

/** Phone overview foot (Figma 209:656). */
export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut} className={className}>
      <button type="submit" className="flex h-[52px] w-full items-center justify-center border border-ink text-btn-lg hover:bg-panel">
        Sign out
      </button>
    </form>
  );
}
