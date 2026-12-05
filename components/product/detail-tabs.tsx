"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type DetailTab = { id: string; label: string; content: React.ReactNode };

/**
 * About / Notes / Our bottles (Figma Product v5 169:2662): 17 px caps tabs, the current one in
 * Regular with a 1.5 px ink rule. Links to #notes or #bottles open that tab.
 */
export function DetailTabs({ tabs }: { tabs: DetailTab[] }) {
  const [current, setCurrent] = useState(tabs[0]?.id);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (!tabs.some((t) => t.id === id)) return;
      setCurrent(id);
      // After the tab opens; the photos above can still move the page on first load.
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  return (
    <div>
      {/* Scroll targets for #notes, #bottles…: the effect above opens the tab. */}
      {tabs.map((t) => <span key={t.id} id={t.id} aria-hidden className="block scroll-mt-28" />)}
      <div role="tablist" aria-label="About this perfume" className="flex gap-6 lg:gap-7">
        {tabs.map((t) => {
          const on = t.id === current;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setCurrent(t.id)}
              onKeyDown={(e) => {
                const i = tabs.findIndex((x) => x.id === t.id);
                const next = e.key === "ArrowRight" ? tabs[(i + 1) % tabs.length] : e.key === "ArrowLeft" ? tabs[(i - 1 + tabs.length) % tabs.length] : null;
                if (next) {
                  setCurrent(next.id);
                  document.getElementById(`tab-${next.id}`)?.focus();
                }
              }}
              tabIndex={on ? 0 : -1}
              className={cn(
                "pb-1.5 text-[15px] tracking-[0.02em] uppercase lg:text-[17px]",
                on ? "border-b-[1.5px] border-ink font-normal" : "font-light hover:text-caramel",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={t.id !== current} className="pt-5 lg:pt-9">
          {t.content}
        </div>
      ))}
    </div>
  );
}
