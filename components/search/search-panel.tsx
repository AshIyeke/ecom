"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductPhoto } from "@/components/product/product-photo";
import { cn } from "@/lib/utils";
import type { InstantResults } from "@/app/api/search/route";

const RECENT_KEY = "oo_recent_searches";
const SUGGESTIONS = ["Oud", "Vanilla", "Tom Ford", "Rose", "Fresh", "Kayali"];

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] text-caramel uppercase";
const CHIP = "inline-flex items-center gap-1.5 border border-ink px-3 py-[7px] text-[13px] hover:bg-panel";

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

/** Bold the part of `text` that matches the query ("Tom Ford **Oud** Wood"). */
function Mark({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <b className="font-bold">{text.slice(i, i + q.length)}</b>
      {text.slice(i + q.length)}
    </>
  );
}

function GemDot({ color }: { color: string }) {
  return <span aria-hidden className="size-[7px] shrink-0 rotate-45" style={{ background: color }} />;
}

/**
 * Search panel (Figma overlay 250:1057, phone 250:1118): big input, then perfumes, brands and notes,
 * and recent searches (kept in this browser only); "See all N results" goes to /search.
 * Used in the header overlay (`onClose`) and on /search without a query.
 */
export function SearchPanel({ onClose, autoFocus = true }: { onClose?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<InstantResults | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const term = q.trim();

  useEffect(() => {
    const t = window.setTimeout(() => setRecent(readRecent()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (r.ok) setRes(await r.json());
      } catch {
        /* aborted */
      }
    }, 180);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);

  const remember = (t: string) => {
    const next = [t, ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
  };
  const forget = (t: string) => {
    const next = readRecent().filter((x) => x !== t);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
  };
  const go = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    remember(t);
    onClose?.();
    router.push(`/search?q=${encodeURIComponent(t)}`);
  };
  const leave = () => {
    if (term.length >= 2) remember(term);
    onClose?.();
  };

  const live = res && term.length >= 2 && res.q === term ? res : null;
  const empty = live && live.total + live.brands.length + live.notes.length === 0;

  const recentList = recent.length > 0 && (
    <div className="flex flex-col gap-3">
      <p className={EYEBROW}>Your recent searches</p>
      <ul className="flex flex-col gap-1">
        {recent.map((r) => (
          <li key={r} className="flex items-center justify-between gap-4 text-[15px] text-soft">
            <button type="button" onClick={() => { setQ(r); go(r); }} className="min-w-0 truncate py-1.5 text-left hover:text-ink">{r}</button>
            <button type="button" onClick={() => forget(r)} aria-label={`Remove ${r} from recent searches`} className="-mr-2 flex size-8 items-center justify-center text-[16px] font-light hover:text-ink">×</button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="flex items-center gap-4 border-b-[1.5px] border-ink px-4 py-4 lg:mx-12 lg:gap-6 lg:px-0 lg:pt-7"
      >
        <label htmlFor="search-q" className="sr-only">Search perfumes, brands and notes</label>
        <input
          ref={input}
          id="search-q"
          name="q"
          type="search"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            // A search field eats the first Escape to clear itself; in the overlay Escape always closes.
            if (e.key === "Escape" && onClose) {
              e.preventDefault();
              leave();
            }
          }}
          placeholder="Perfume, brand or note"
          className="h-10 min-w-0 flex-1 bg-transparent text-[24px] font-light outline-none placeholder:text-soft/50 lg:h-[52px] lg:text-[40px] [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" onClick={() => { setQ(""); setRes(null); input.current?.focus(); }} className="hidden text-[13px] font-medium tracking-[0.03em] text-soft uppercase underline underline-offset-2 lg:inline">
            Clear
          </button>
        )}
        {onClose && (
          <button type="button" onClick={leave} className="text-[13px] font-medium tracking-[0.03em] uppercase">
            <span className="lg:hidden">Cancel</span>
            <span className="hidden lg:inline">Close&nbsp;&nbsp;×</span>
          </button>
        )}
      </form>

      <div className="flex flex-1 flex-col gap-8 px-4 pt-6 pb-8 lg:flex-row lg:gap-18 lg:px-12 lg:pt-8 lg:pb-8" aria-live="polite">
        {!live ? (
          <>
            <div className="flex flex-col gap-3 lg:flex-1">
              <p className={EYEBROW}>Try</p>
              <ul className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <li key={s}><button type="button" onClick={() => { setQ(s); go(s); }} className={CHIP}>{s}</button></li>
                ))}
              </ul>
            </div>
            {recentList && <div className="lg:w-65 lg:shrink-0">{recentList}</div>}
          </>
        ) : empty ? (
          <div className="flex flex-col gap-3 lg:flex-1">
            <p className="text-[15px]">No perfumes match &ldquo;{term}&rdquo;.</p>
            <p className="text-[14px] text-soft">
              Check the spelling, try a note like oud or vanilla, or <Link href={`/contact?find=${encodeURIComponent(term)}`} onClick={leave} className="text-ink underline underline-offset-2">ask us to find it</Link>.
            </p>
          </div>
        ) : (
          <>
            {live.products.length > 0 && (
              <div className="flex flex-col gap-1.5 lg:flex-1">
                <p className={EYEBROW}>Perfumes</p>
                <ul>
                  {live.products.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/p/${p.slug}`} onClick={leave} className="flex items-center gap-4 py-2.5 hover:bg-panel">
                        <span className="relative h-[50px] w-10 shrink-0 bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:h-15 lg:w-12">
                          {p.image && <ProductPhoto src={p.image} alt="" fill sizes="48px" className={p.image.startsWith("/") ? "object-cover" : "object-contain p-1 mix-blend-multiply"} />}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                          <span className="truncate text-[15px]"><Mark text={p.name} q={term} /></span>
                          <span className="truncate text-[12px] text-soft">{p.sub}</span>
                        </span>
                        {p.price && <span className="tabular shrink-0 text-[14px] font-medium">{p.price}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(live.brands.length > 0 || live.notes.length > 0) && (
              <div className="flex flex-col gap-3 lg:w-75 lg:shrink-0">
                {/* Desktop: brands as a list, then notes as chips. Phone: one chip row. */}
                <p className={cn(EYEBROW, "lg:hidden")}>Brands and notes</p>
                {live.brands.length > 0 && (
                  <>
                    <p className={cn(EYEBROW, "hidden lg:block")}>Brands</p>
                    <ul className="hidden flex-col lg:flex">
                      {live.brands.map((b) => (
                        <li key={b.href}><Link href={b.href} onClick={leave} className="block py-1 text-[15px] hover:underline">{b.name}</Link></li>
                      ))}
                    </ul>
                  </>
                )}
                {live.notes.length > 0 && <p className={cn(EYEBROW, "hidden lg:block")}>Notes</p>}
                <ul className="flex flex-wrap gap-2">
                  {live.brands.map((b) => (
                    <li key={b.href} className="lg:hidden"><Link href={b.href} onClick={leave} className={CHIP}>{b.name}</Link></li>
                  ))}
                  {live.notes.map((n) => (
                    <li key={n.href}>
                      <Link href={n.href} onClick={leave} className={CHIP}>
                        <GemDot color={n.gem} />
                        <Mark text={n.name} q={term} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {recentList && <div className="lg:w-65 lg:shrink-0">{recentList}</div>}
          </>
        )}
      </div>

      {live && live.total > 0 && (
        <div className="sticky bottom-0 flex items-center gap-6 border-t border-line bg-canvas px-4 py-4 lg:static lg:mx-12 lg:px-0 lg:pt-5 lg:pb-10">
          <button type="button" onClick={() => go(term)} className="flex h-[52px] w-full items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] lg:w-auto">
            <span className="lg:hidden">See all {live.total} {live.total === 1 ? "result" : "results"}</span>
            <span className="hidden lg:inline">See all {live.total} {live.total === 1 ? "result" : "results"} for &ldquo;{term}&rdquo;</span>
          </button>
          <Link href="/finder" onClick={leave} className="hidden text-[13px] font-medium tracking-[0.03em] uppercase underline underline-offset-2 lg:inline">
            Not sure what you like? Take the scent quiz
          </Link>
        </div>
      )}
    </div>
  );
}
