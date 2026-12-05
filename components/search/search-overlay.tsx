"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SearchPanel } from "./search-panel";

/** Opens the search overlay from anywhere (header icons). */
export function openSearch() {
  window.dispatchEvent(new Event("oo:search"));
}

/**
 * Search overlay (Figma 250:1054 / phone 250:1118): a native dialog dropped from the top on desktop with
 * the page dimmed behind, full screen on the phone. Escape, Close or following a result closes it.
 */
export function SearchOverlay() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);
  const path = usePathname();

  useEffect(() => {
    const open = () => {
      setRound((n) => n + 1); // fresh panel each time
      dialog.current?.showModal();
    };
    window.addEventListener("oo:search", open);
    return () => window.removeEventListener("oo:search", open);
  }, []);

  useEffect(() => {
    dialog.current?.close();
  }, [path]);

  return (
    <dialog
      ref={dialog}
      aria-label="Search"
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-canvas p-0 text-ink backdrop:bg-ink/40 lg:bottom-auto lg:h-auto lg:max-h-[85dvh]"
    >
      {round > 0 && <SearchPanel key={round} onClose={() => dialog.current?.close()} />}
    </dialog>
  );
}

/** Header search icon: a real link to /search that opens the overlay instead when scripts run. */
export function SearchButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <a
      href="/search"
      aria-label="Search"
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openSearch();
      }}
    >
      {children}
    </a>
  );
}
