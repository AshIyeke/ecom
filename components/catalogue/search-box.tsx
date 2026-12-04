"use client";

import { useEffect, useRef, useState } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

type Instant = {
  q: string;
  products: { slug: string; brand: string; name: string; price: string | null; image: string | null }[];
  brands: { slug: string; name: string }[];
  families: { id: string; name: string; gem: string }[];
};

const RECENT_KEY = "oo_recent_searches";
const SUGGESTIONS = ["Oud", "Vanilla", "Tom Ford", "Rose", "Fresh", "Under ₦100,000"];

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Search field with instant results; Enter goes to the full results page. */
export function SearchBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [instant, setInstant] = useState<Instant | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setRecent(readRecent()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2 || term === initial) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (res.ok) setInstant(await res.json());
      } catch {
        /* aborted */
      }
    }, 180);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q, initial]);

  const go = (term: string) => {
    const t = term.trim();
    if (!t) return;
    if (/^under/i.test(t)) return router.push("/under/100000");
    const next = [t, ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
    setInstant(null);
    router.push(`/search?q=${encodeURIComponent(t)}`);
  };

  const showInstant = instant && q.trim().length >= 2 && q.trim() !== initial;

  return (
    <div className="relative">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="flex items-center border-b border-ink"
      >
        <Search className="size-5 shrink-0" strokeWidth={1.4} aria-hidden />
        <label htmlFor="search-q" className="sr-only">Search perfumes, brands and notes</label>
        <input
          ref={input}
          id="search-q"
          name="q"
          type="search"
          autoFocus={!initial}
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Perfume, brand or note"
          className="h-16 min-w-0 flex-1 bg-transparent px-4 text-[20px] font-light outline-none placeholder:text-soft/60 lg:text-[24px] [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" aria-label="Clear search" onClick={() => { setQ(""); setInstant(null); input.current?.focus(); }} className="inline-flex size-11 items-center justify-center">
            <X className="size-4" />
          </button>
        )}
      </form>

      {!q && (
        <div className="mt-6 flex flex-col gap-5">
          {recent.length > 0 && (
            <div>
              <p className="text-meta font-normal text-soft">Recent</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button key={r} type="button" onClick={() => { setQ(r); go(r); }} className="h-9 border border-line px-3 text-body hover:border-ink">{r}</button>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="text-meta font-normal text-soft">Try</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => { setQ(s); go(s); }} className="h-9 border border-line px-3 text-body hover:border-ink">{s}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showInstant && (
        <div className="absolute inset-x-0 top-full z-30 border border-t-0 border-ink bg-canvas p-4 shadow-[0_12px_32px_rgba(27,27,25,0.08)]" aria-live="polite">
          {instant.products.length + instant.brands.length + instant.families.length === 0 ? (
            <p className="py-4 text-body text-soft">No matches for &ldquo;{q}&rdquo;. Check the spelling, or try a note like oud or vanilla.</p>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_220px]">
              <ul className="flex flex-col">
                {instant.products.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/p/${p.slug}`} className="flex items-center gap-4 p-2 hover:bg-panel">
                      <span className="relative size-12 shrink-0 bg-panel">
                        {p.image && <ProductPhoto src={p.image} alt="" fill sizes="48px" className="object-contain p-1" />}
                      </span>
                      <span className="min-w-0 flex-1 text-body">
                        <span className="font-medium">{p.brand}</span> <span className="font-light">{p.name}</span>
                      </span>
                      {p.price && <span className="tabular text-meta">{p.price}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-4">
                {instant.brands.length > 0 && (
                  <div>
                    <p className="text-meta font-normal text-soft">Brands</p>
                    {instant.brands.map((b) => <Link key={b.slug} href={`/brands/${b.slug}`} className="block py-1.5 text-body hover:underline">{b.name}</Link>)}
                  </div>
                )}
                {instant.families.length > 0 && (
                  <div>
                    <p className="text-meta font-normal text-soft">Scent families</p>
                    {instant.families.map((f) => (
                      <Link key={f.id} href={`/families/${f.id}`} className="flex items-center gap-2 py-1.5 text-body hover:underline">
                        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: f.gem }} />{f.name}
                      </Link>
                    ))}
                  </div>
                )}
                <button type="button" onClick={() => go(q)} className="text-left text-btn-sm underline underline-offset-4">See all results</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
