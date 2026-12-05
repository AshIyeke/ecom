"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Gem } from "@/components/ui/gem";
import { cn } from "@/lib/utils";

export type FilterOption = { id: string; label: string; count?: number; gem?: string };
export type FilterGroup = { key: string; label: string; options: FilterOption[] };
export type ShelfLink = { href: string; label: string };

export const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "bestselling", label: "Bestselling" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
] as const;

function useFilterUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const selected = (key: string) => (params.get(key)?.split(",").filter(Boolean) ?? []);
  const push = (next: URLSearchParams) => {
    next.delete("page");
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  const toggle = (key: string, id: string) => {
    const next = new URLSearchParams(params.toString());
    const cur = selected(key);
    const val = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (val.length) next.set(key, val.join(","));
    else next.delete(key);
    push(next);
  };
  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    push(next);
  };
  const clear = (keys: string[]) => {
    const next = new URLSearchParams(params.toString());
    keys.forEach((k) => next.delete(k));
    push(next);
  };
  return { pathname, params, selected, toggle, set, clear, pending };
}

/** Pill chip (Figma "Chip"): 1 px ink outline, ink fill when on. The one rounded shape in the system. */
function Chip({ on, gem, children, ...props }: React.ComponentProps<"button"> & { on: boolean; gem?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...props}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ink px-3 py-1.5 text-[12px] leading-none whitespace-nowrap transition-colors disabled:cursor-default disabled:opacity-35",
        on ? "bg-ink text-on-ink" : "bg-canvas text-ink hover:bg-panel",
        props.className,
      )}
    >
      {gem && <Gem color={gem} className="h-[9.6px] w-3" />}
      {children}
    </button>
  );
}

/** Three stepped bars (Figma "Icon · filter"). */
function FilterIcon() {
  return (
    <span aria-hidden className="flex flex-col items-center gap-[3px]">
      <span className="h-[1.5px] w-3.5 bg-current" />
      <span className="h-[1.5px] w-2.5 bg-current" />
      <span className="h-[1.5px] w-1.5 bg-current" />
    </span>
  );
}

function Caret() {
  return <span aria-hidden className="size-0 border-x-4 border-t-[5px] border-x-transparent border-t-current" />;
}

/** Native select laid over a styled box: the platform picker on phones, keyboard-friendly everywhere. */
function SortSelect({ value, onChange, className, children, featured }: { value: string; onChange: (v: string) => void; className?: string; children: React.ReactNode; featured: string }) {
  return (
    <label className={cn("relative flex cursor-pointer items-center justify-center gap-2.5", className)}>
      {children}
      <Caret />
      <select
        aria-label="Sort by"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {SORTS.map((s) => (
          <option key={s.id} value={s.id}>{s.id === "featured" ? featured : s.label}</option>
        ))}
      </select>
    </label>
  );
}

/**
 * Shelf filter row (Figma Shop 178:341, phone 179:355 + sheet 179:525).
 * Desktop: Filter button, family chips, count, Sort box. Phone: sticky Filter | Sort bar.
 * Filter opens the chip sheet (bottom sheet on phone, side panel on desktop).
 */
export function FilterBar({
  groups,
  total,
  shelves = [],
  noun = "perfume",
  featuredLabel = "Featured",
}: {
  groups: FilterGroup[];
  total: number;
  shelves?: ShelfLink[];
  noun?: string;
  /** Name of the default order, eg "Best match" on search. */
  featuredLabel?: string;
}) {
  const { pathname, params, selected, toggle, set, clear, pending } = useFilterUrl();
  const [sheet, setSheet] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const sort = params.get("sort") ?? "featured";
  const sortLabel = sort === "featured" ? featuredLabel : (SORTS.find((s) => s.id === sort)?.label ?? featuredLabel);
  const inStock = params.get("instock") === "1";
  const keys = [...groups.map((g) => g.key), "instock"];
  const family = groups.find((g) => g.key === "family");
  const count = `${total} ${total === 1 ? noun : `${noun}s`}`;

  const chips = groups.flatMap((g) =>
    selected(g.key).map((id) => ({ key: g.key, id, label: g.options.find((o) => o.id === id)?.label ?? id })),
  );
  const activeCount = chips.length + (inStock ? 1 : 0);

  useEffect(() => {
    if (!sheet) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    const opener = openerRef.current;
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [sheet]);

  const openSheet = (e: React.MouseEvent<HTMLButtonElement>) => {
    openerRef.current = e.currentTarget;
    setSheet(true);
  };
  const sortTo = (v: string) => set("sort", v === "featured" ? null : v);

  return (
    <div aria-busy={pending}>
      {/* Desktop row */}
      <div className="hidden items-center gap-2.5 py-5 lg:flex">
        <button type="button" onClick={openSheet} className="flex h-11 items-center gap-2.5 border border-ink px-5 text-btn-sm hover:bg-panel">
          <FilterIcon /> Filter{activeCount ? ` (${activeCount})` : ""}
        </button>
        {family?.options.map((o) => (
          <Chip key={o.id} gem={o.gem} on={selected("family").includes(o.id)} disabled={!selected("family").includes(o.id) && o.count === 0} onClick={() => toggle("family", o.id)}>
            {o.label}
          </Chip>
        ))}
        <span className="ml-auto text-[13px] text-soft tabular" aria-live="polite">{count}</span>
        <SortSelect value={sort} onChange={sortTo} featured={featuredLabel} className="h-10 border border-ink px-3.5 text-[12px] tracking-[0.03em] uppercase">
          <span><span className="font-medium">Sort by:</span> <span className="font-light">{sortLabel}</span></span>
        </SortSelect>
      </div>

      {/* Phone: sticky Filter | Sort under the header */}
      <div className="sticky top-[51px] z-30 -mx-4 flex md:-mx-8 border-b border-line bg-canvas lg:hidden">
        <button type="button" onClick={openSheet} className="flex h-[52px] flex-1 items-center justify-center gap-2.5 border-r border-line text-[12px] font-medium tracking-[0.03em] uppercase">
          <FilterIcon /> Filter{activeCount ? ` (${activeCount})` : ""}
        </button>
        <SortSelect value={sort} onChange={sortTo} featured={featuredLabel} className="h-[52px] flex-1 text-[12px] font-medium tracking-[0.03em] uppercase">
          <span>Sort: {sortLabel}</span>
        </SortSelect>
      </div>
      <p className="py-3.5 text-[11px] text-soft tabular lg:hidden" aria-live="polite">{count}</p>

      {chips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <Chip key={`${c.key}:${c.id}`} on onClick={() => toggle(c.key, c.id)} aria-label={`Remove ${c.label}`}>
              {c.label} <span aria-hidden className="text-[14px] leading-none">×</span>
            </Chip>
          ))}
          <button type="button" onClick={() => clear(keys)} className="ml-1 text-meta underline underline-offset-2">
            Clear all
          </button>
        </div>
      )}

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-ink/30 lg:items-stretch" onClick={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter"
            className="flex max-h-[88dvh] w-full flex-col rounded-t-2xl bg-canvas shadow-[0_-8px_32px_rgba(0,0,0,0.15)] lg:max-h-none lg:w-[454px] lg:rounded-none lg:shadow-[-8px_0_32px_rgba(0,0,0,0.15)]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-line px-4 pt-5 pb-4 lg:px-6">
              <h2 className="text-[16px] font-medium tracking-[0.03em] uppercase">Filter</h2>
              <button ref={closeRef} type="button" aria-label="Close" onClick={() => setSheet(false)} className="-mr-2 inline-flex size-10 items-center justify-center text-[24px] leading-none font-light">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto" data-lenis-prevent>
              {shelves.length > 0 && (
                <fieldset className="flex flex-col gap-3 border-b border-line px-4 py-5 lg:px-6">
                  <legend className="float-left mb-3 text-[12px] font-medium tracking-[0.03em] uppercase">Shelf</legend>
                  <div className="clear-left flex flex-wrap gap-2">
                    {shelves.map((s) => {
                      const on = pathname === s.href;
                      return (
                        <Link
                          key={s.href}
                          href={s.href}
                          aria-current={on ? "page" : undefined}
                          onClick={() => setSheet(false)}
                          className={cn("inline-flex items-center rounded-full border border-ink px-3 py-1.5 text-[12px] leading-none", on ? "bg-ink text-on-ink" : "bg-canvas hover:bg-panel")}
                        >
                          {s.label}
                        </Link>
                      );
                    })}
                  </div>
                </fieldset>
              )}
              {groups.map((g) => (
                <fieldset key={g.key} className="border-b border-line px-4 py-5 lg:px-6">
                  <legend className="float-left mb-3 text-[12px] font-medium tracking-[0.03em] uppercase">{g.label}</legend>
                  <div className="clear-left flex flex-wrap gap-2">
                    {g.options.map((o) => {
                      const on = selected(g.key).includes(o.id);
                      return (
                        <Chip key={o.id} gem={o.gem} on={on} disabled={!on && o.count === 0} onClick={() => toggle(g.key, o.id)}>
                          {o.label}
                        </Chip>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <div className="px-4 py-5 lg:px-6">
                <Chip on={inStock} onClick={() => set("instock", inStock ? null : "1")}>In stock only</Chip>
              </div>
            </div>
            <div className="flex shrink-0 gap-3 border-t border-line px-4 pt-4 pb-7 lg:px-6">
              <button type="button" onClick={() => clear(keys)} className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-panel">
                Clear all
              </button>
              <button type="button" onClick={() => setSheet(false)} className="flex h-[52px] flex-1 items-center justify-center bg-ink px-4 text-btn-lg text-on-ink hover:bg-[#33332f]">
                {pending ? "Updating…" : `Show ${count}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
