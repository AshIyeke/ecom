"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconClose, IconMenu } from "@/components/ui/icons";
import { Logo } from "./logo";
import { MENU_ABOUT, MENU_HELP, MENU_SHOP } from "./nav-items";

/** Phone menu (Figma 580:5434): full-height panel, Escape closes, focus returns to the button. */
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
        className="inline-flex"
      >
        <IconMenu />
      </button>
      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-canvas" data-lenis-prevent>
          <div className="flex shrink-0 items-center justify-between py-1 pr-1 pl-4">
            <Logo size={[17, 17]} />
            <button
              type="button"
              aria-label="Close menu"
              autoFocus
              onClick={() => {
                setOpen(false);
                button.current?.focus();
              }}
              className="inline-flex size-11 items-center justify-center"
            >
              <IconClose />
            </button>
          </div>
          <nav
            aria-label="Main"
            className="flex flex-1 flex-col overflow-y-auto"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
            }}
          >
            <ul className="flex flex-col px-4 pt-4 pb-2">
              {MENU_SHOP.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="block border-b border-line py-3 text-[24px] leading-tight font-light">{item.label}</Link>
                </li>
              ))}
            </ul>
            <ul className="flex flex-col gap-0.5 p-4">
              {[MENU_HELP[0], { href: "/account", label: signedIn ? "Your account" : "Sign in or join" }, ...MENU_HELP.slice(1)].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="block py-2.5 text-[15px] text-soft hover:text-ink">{item.label}</Link>
                </li>
              ))}
            </ul>
            <ul className="flex flex-col gap-0.5 border-t border-line p-4 pb-8">
              {MENU_ABOUT.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="block py-2.5 text-[15px] text-soft hover:text-ink">{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
