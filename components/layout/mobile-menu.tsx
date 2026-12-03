"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { MAIN_NAV } from "./nav-items";

/** Phone menu: full-height panel, Escape closes, focus returns to the button. */
export function MobileMenu({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="-ml-3 inline-flex size-11 items-center justify-center"
      >
        <Menu className="size-5" strokeWidth={1.4} />
      </button>
      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-canvas" data-lenis-prevent>
          <div className="px-edge flex h-16 items-center justify-between border-b border-line">
            <span className="text-logo">
              OUD <span className="italic">&amp;</span> ORIGIN
            </span>
            <button
              type="button"
              aria-label="Close menu"
              autoFocus
              onClick={() => {
                setOpen(false);
                button.current?.focus();
              }}
              className="-mr-3 inline-flex size-11 items-center justify-center"
            >
              <X className="size-5" strokeWidth={1.4} />
            </button>
          </div>
          <nav
            aria-label="Main"
            className="px-edge flex flex-1 flex-col overflow-y-auto py-6"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
            }}
          >
            {MAIN_NAV.map((item) => (
              <Link key={item.href} href={item.href} className="text-h2 border-b border-line py-4">
                {item.label}
              </Link>
            ))}
            <div className="mt-8 flex flex-col gap-4 text-body-lg">
              <Link href="/search">Search</Link>
              <Link href="/layering">Layering sets</Link>
              <Link href="/discovery">Discovery sets</Link>
              <Link href="/brands">Brands A to Z</Link>
              <Link href="/track">Track an order</Link>
              <Link href="/account">{signedIn ? "Your account" : "Sign in"}</Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
