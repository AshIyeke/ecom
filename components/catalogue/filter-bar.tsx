"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FilterOption = { id: string; label: string; count?: number; gem?: string };
export type FilterGroup = { key: string; label: string; options: FilterOption[] };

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
  return { params, selected, toggle, set, clear, pending };
}

function OptionList({ group, selected, onToggle }: { group: FilterGroup; selected: string[]; onToggle: (id: string) => void }) {
  return (
    <ul className="flex flex-col">
      {group.options.map((o) => {
        const on = selected.includes(o.id);
        const disabled = !on && o.count === 0;
        return (
          <li key={o.id}>
            <label className={cn("flex cursor-pointer items-center gap-3 py-2 text-body", disabled && "cursor-default opacity-40")}>
              <input
                type="checkbox"
                checked={on}
                disabled={disabled}
                onChange={() => onToggle(o.id)}
                className="size-[18px] shrink-0 cursor-pointer appearance-none border border-ink bg-canvas checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22><path d=%22M3.5 8.5l3 3 6-7%22 stroke=%22%23FFFEFC%22 stroke-width=%221.6%22/></svg>')] checked:bg-center checked:bg-no-repeat"
              />
              {o.gem && <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: o.gem }} />}
              <span className="flex-1">{o.label}</span>
              {o.count !== undefined && <span className="tabular text-meta font-normal text-soft">{o.count}</span>}
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function Dropdown({ group, selected, onToggle }: { group: FilterGroup; selected: string[]; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-11 items-center gap-2 border px-4 text-btn-sm transition-colors",
          selected.length ? "border-ink" : "border-line hover:border-ink",
        )}
      >
        {group.label}
        {selected.length > 0 && <span className="tabular">({selected.length})</span>}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute top-full left-0 z-30 mt-1 max-h-[360px] w-72 overflow-y-auto border border-ink bg-canvas px-4 py-2" data-lenis-prevent>
          <OptionList group={group} selected={selected} onToggle={onToggle} />
        </div>
      )}
    </div>
  );
}

export function FilterBar({ groups, total }: { groups: FilterGroup[]; total: number }) {
  const { params, selected, toggle, set, clear, pending } = useFilterUrl();
  const [sheet, setSheet] = useState(false);
  const sort = params.get("sort") ?? "featured";
  const inStock = params.get("instock") === "1";
  const keys = [...groups.map((g) => g.key), "instock"];

  const chips = groups.flatMap((g) =>
    selected(g.key).map((id) => ({ key: g.key, id, label: g.options.find((o) => o.id === id)?.label ?? id })),
  );
  const activeCount = chips.length + (inStock ? 1 : 0);

  useEffect(() => {
    if (!sheet) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [sheet]);

  return (
    <div className="mb-8 lg:mb-10" aria-busy={pending}>
      {/* Desktop */}
      <div className="hidden items-center gap-2 lg:flex">
        {groups.map((g) => (
          <Dropdown key={g.key} group={g} selected={selected(g.key)} onToggle={(id) => toggle(g.key, id)} />
        ))}
        <label className={cn("flex h-11 cursor-pointer items-center gap-2 border px-4 text-btn-sm", inStock ? "border-ink" : "border-line hover:border-ink")}>
          <input type="checkbox" className="sr-only" checked={inStock} onChange={() => set("instock", inStock ? null : "1")} />
          In stock only
        </label>
        <div className="ml-auto flex items-center gap-4">
          <span className="tabular text-meta font-normal text-soft" aria-live="polite">
            {total} {total === 1 ? "perfume" : "perfumes"}
          </span>
          <label className="flex items-center gap-2 text-meta">
            <span className="text-soft">Sort</span>
            <select
              value={sort}
              onChange={(e) => set("sort", e.target.value === "featured" ? null : e.target.value)}
              className="h-11 border border-line bg-canvas px-3 text-body hover:border-ink"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Phone */}
      <div className="flex items-center justify-between lg:hidden">
        <Button variant="secondary" size="sm" onClick={() => setSheet(true)}>
          <SlidersHorizontal /> Filter and sort{activeCount ? ` (${activeCount})` : ""}
        </Button>
        <span className="tabular text-meta font-normal text-soft" aria-live="polite">{total} perfumes</span>
      </div>

      {chips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button
              key={`${c.key}:${c.id}`}
              type="button"
              onClick={() => toggle(c.key, c.id)}
              className="flex h-8 items-center gap-1.5 bg-panel px-3 text-meta hover:bg-line"
              aria-label={`Remove ${c.label}`}
            >
              {c.label} <X className="size-3" />
            </button>
          ))}
          <button type="button" onClick={() => clear(keys)} className="ml-1 text-meta underline underline-offset-2">
            Clear all
          </button>
        </div>
      )}

      {sheet && (
        <div role="dialog" aria-modal="true" aria-label="Filter and sort" className="fixed inset-0 z-50 flex flex-col bg-canvas lg:hidden">
          <div className="px-edge flex h-16 shrink-0 items-center justify-between border-b border-line">
            <h2 className="text-btn-lg">Filter and sort</h2>
            <button type="button" autoFocus aria-label="Close" onClick={() => setSheet(false)} className="-mr-3 inline-flex size-11 items-center justify-center">
              <X className="size-5" strokeWidth={1.4} />
            </button>
          </div>
          <div className="px-edge flex-1 overflow-y-auto pb-6" data-lenis-prevent>
            <fieldset className="border-b border-line py-5">
              <legend className="text-eyebrow mb-3">Sort</legend>
              {SORTS.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-3 py-2 text-body">
                  <input
                    type="radio"
                    name="sort"
                    checked={sort === s.id}
                    onChange={() => set("sort", s.id === "featured" ? null : s.id)}
                    className="size-[18px] cursor-pointer appearance-none rounded-full border border-ink checked:border-[6px]"
                  />
                  {s.label}
                </label>
              ))}
            </fieldset>
            {groups.map((g) => (
              <details key={g.key} className="group border-b border-line" open={selected(g.key).length > 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-btn-sm">
                  {g.label} {selected(g.key).length > 0 && `(${selected(g.key).length})`}
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <div className="pb-4">
                  <OptionList group={g} selected={selected(g.key)} onToggle={(id) => toggle(g.key, id)} />
                </div>
              </details>
            ))}
            <label className="flex cursor-pointer items-center justify-between py-5 text-btn-sm">
              In stock only
              <input type="checkbox" checked={inStock} onChange={() => set("instock", inStock ? null : "1")} className="size-5 accent-ink" />
            </label>
          </div>
          <div className="px-edge grid shrink-0 grid-cols-2 gap-2 border-t border-line py-4">
            <Button variant="secondary" size="sm" onClick={() => clear(keys)}>Clear all</Button>
            <Button size="sm" onClick={() => setSheet(false)}>Show {total}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
