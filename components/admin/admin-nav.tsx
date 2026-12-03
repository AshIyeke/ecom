"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Group = { group: string; items: { href: string; label: string }[] };

export function AdminNav({ groups, onNavigate }: { groups: Group[]; onNavigate?: () => void }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav aria-label="Admin" className="flex flex-col gap-6">
      {groups.map((g) => (
        <div key={g.group}>
          <p className="mb-2 px-3 text-meta font-normal text-on-ink-soft">{g.group}</p>
          <ul className="flex flex-col">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  onClick={onNavigate}
                  aria-current={active(i.href) ? "page" : undefined}
                  className={cn(
                    "block border-l-2 px-3 py-2 text-body transition-colors",
                    active(i.href) ? "border-canvas text-on-ink" : "border-transparent text-on-ink-soft hover:text-on-ink",
                  )}
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
