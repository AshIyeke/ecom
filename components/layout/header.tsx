import Link from "next/link";
import { IconBag, IconHeart, IconSearch, IconUser } from "@/components/ui/icons";
import { Logo } from "./logo";
import { MAIN_NAV } from "./nav-items";
import { MobileMenu } from "./mobile-menu";
import { SearchButton } from "@/components/search/search-overlay";

const SHELVES = MAIN_NAV.filter((i) => i.href !== "/finder");

/**
 * Figma: Storefront · Header (desktop 181:346, phone 183:367).
 * Desktop: shelves left, wordmark centred, Scent quiz (or "Hi, Ada" signed in, Figma 337:2060) + search/account/saved/bag right.
 * Phone: menu + search left, wordmark, saved + bag right.
 */
export function Header({ bagCount = 0, signedIn = false, firstName = null }: { bagCount?: number; signedIn?: boolean; firstName?: string | null }) {
  const bagLabel = `Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 py-[14px] lg:px-12 lg:py-[22px]">
        {/* Left */}
        <div className="flex items-center gap-4">
          <div className="lg:hidden">
            <MobileMenu signedIn={signedIn} />
          </div>
          <SearchButton className="inline-flex lg:hidden">
            <IconSearch />
          </SearchButton>
          <nav aria-label="Main" className="hidden items-center gap-7 text-body lg:flex">
            {SHELVES.map((item) => (
              <Link key={item.href} href={item.href} className="link-quiet whitespace-nowrap">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <Logo className="justify-self-center" size={[16.667, 25]} />

        {/* Right */}
        <div className="flex items-center justify-self-end gap-4 lg:gap-5">
          {signedIn && firstName ? (
            <Link href="/account" className="link-quiet hidden max-w-[160px] truncate text-body whitespace-nowrap lg:inline">
              Hi, {firstName}
            </Link>
          ) : (
            <Link href="/finder" className="link-quiet hidden text-body whitespace-nowrap lg:inline">
              Scent quiz
            </Link>
          )}
          <SearchButton className="hidden lg:inline-flex">
            <IconSearch />
          </SearchButton>
          <Link href="/account" aria-label={signedIn ? "Your account" : "Sign in"} className="hidden lg:inline-flex">
            <IconUser />
          </Link>
          <Link href="/account/wishlist" aria-label="Saved" className="inline-flex">
            <IconHeart />
          </Link>
          <Link href="/bag" aria-label={bagLabel} className="inline-flex items-center gap-1.5">
            <IconBag />
            {bagCount > 0 && (
              <span aria-hidden className="tabular hidden text-meta lg:inline">
                {bagCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
