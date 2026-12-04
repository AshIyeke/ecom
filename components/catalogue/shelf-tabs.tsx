import Link from "next/link";
import { cn } from "@/lib/utils";

export const SHELVES = [
  { href: "/shop", label: "All" },
  { href: "/our-perfumes", label: "Our own perfumes" },
  { href: "/designer-brands", label: "Designer brands" },
  { href: "/body-mists", label: "Body mists" },
  { href: "/discovery", label: "Discovery sets" },
];

/** Shelf tabs (Figma Shop 178:330, phone swipe 179:344): current shelf Medium with a 1.5 px ink rule, others Light. */
export function ShelfTabs({ current }: { current: string }) {
  return (
    <nav aria-label="Shelves" className="-mx-4 overflow-x-auto border-b border-line [scrollbar-width:none] md:-mx-8 lg:mx-0">
      <ul className="flex gap-6 px-4 pt-[18px] md:px-8 lg:gap-9 lg:px-0 lg:pt-7">
        {SHELVES.map((s) => {
          const on = s.href === current;
          return (
            <li key={s.href} className="shrink-0">
              <Link
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "block pb-3 text-[12px] tracking-[0.03em] whitespace-nowrap uppercase lg:pb-3.5 lg:text-[14px]",
                  on ? "border-b-[1.5px] border-ink font-medium" : "font-light hover:text-caramel",
                )}
              >
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
