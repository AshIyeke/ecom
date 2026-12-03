"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { AdminNav } from "./admin-nav";

type Group = { group: string; items: { href: string; label: string }[] };

/** Ink sidebar on desktop; a top bar with a slide-down menu on phones. */
export function AdminShell({ groups, who, children }: { groups: Group[]; who: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[232px_1fr]">
      <div className="hidden bg-ink lg:block print:!hidden">
      <aside className="sticky top-0 flex h-dvh flex-col justify-between overflow-y-auto px-4 py-6">
        <div>
          <Link href="/admin" className="mb-8 block px-3 font-logo text-[17px] tracking-[0.2em] whitespace-nowrap text-on-ink uppercase">
            Oud <span className="italic tracking-normal">&amp;</span> Origin
          </Link>
          <AdminNav groups={groups} />
        </div>
        <div className="px-3 pt-6 text-meta font-normal text-on-ink-soft">{who}</div>
      </aside>
      </div>

      <header className="sticky top-0 z-40 flex h-14 print:hidden items-center justify-between bg-ink px-4 lg:hidden">
        <Link href="/admin" className="font-logo text-[17px] tracking-[0.2em] text-on-ink uppercase">
          Oud <span className="italic tracking-normal">&amp;</span> Origin
        </Link>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="admin-menu" className="p-2 text-on-ink">
          {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
        </button>
      </header>
      {open && (
        <div id="admin-menu" className="fixed inset-x-0 top-14 bottom-0 z-40 overflow-y-auto bg-ink px-4 py-6 lg:hidden">
          <AdminNav groups={groups} onNavigate={() => setOpen(false)} />
          <div className="mt-8 px-3 text-meta font-normal text-on-ink-soft">{who}</div>
        </div>
      )}

      <main id="main" className="min-w-0 px-4 py-6 lg:px-10 lg:py-10 print:p-0">{children}</main>
    </div>
  );
}
