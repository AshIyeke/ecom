import Link from "next/link";
import { Search, User, ShoppingBag } from "lucide-react";
import { Logo } from "./logo";
import { MAIN_NAV } from "./nav-items";
import { MobileMenu } from "./mobile-menu";

/**
 * v6 header: desktop logo left, nav centre, search/account/bag right.
 * Phone: menu, logo centred, bag. Sticky on canvas with a hairline.
 */
export function Header({ bagCount = 0, signedIn = false }: { bagCount?: number; signedIn?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-sm">
      <div className="px-edge grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:h-[72px] lg:grid-cols-[auto_1fr_auto] lg:gap-10">
        <div className="lg:hidden">
          <MobileMenu signedIn={signedIn} />
        </div>
        <Logo className="justify-self-center lg:justify-self-start" />
        <nav aria-label="Main" className="hidden justify-center gap-8 lg:flex">
          {MAIN_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-btn-sm link-quiet py-2">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-self-end gap-1">
          <Link href="/search" aria-label="Search" className="hidden size-11 items-center justify-center hover:bg-panel lg:inline-flex">
            <Search className="size-5" strokeWidth={1.4} />
          </Link>
          <Link
            href="/account"
            aria-label={signedIn ? "Your account" : "Sign in"}
            className="hidden size-11 items-center justify-center hover:bg-panel lg:inline-flex"
          >
            <User className="size-5" strokeWidth={1.4} />
          </Link>
          <Link href="/bag" aria-label={`Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`} className="relative inline-flex size-11 items-center justify-center hover:bg-panel">
            <ShoppingBag className="size-5" strokeWidth={1.4} />
            {bagCount > 0 && (
              <span aria-hidden className="tabular absolute top-1.5 right-1 flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-[10px] font-semibold text-on-ink">
                {bagCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
