import type { Metadata } from "next";
import Link from "next/link";
import { searchCatalogue } from "@/lib/data/search";
import { SearchBox } from "@/components/catalogue/search-box";
import { ProductGrid } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const r = await searchCatalogue(q);
  const searched = r.q.length >= 2;

  return (
    <div className="px-edge pt-8 pb-section lg:pt-12">
      <h1 className="sr-only">Search</h1>
      <div className="mx-auto max-w-3xl">
        <SearchBox key={q} initial={q} />
      </div>

      {searched && (
        <div className="mt-12">
          {(r.brands.length > 0 || r.families.length > 0) && (
            <div className="mb-8 flex flex-wrap items-center gap-2">
              {r.brands.map((b) => (
                <Link key={b.slug} href={`/brands/${b.slug}`} className="h-9 border border-ink px-3 text-body leading-9">Brand: {b.name}</Link>
              ))}
              {r.families.map((f) => (
                <Link key={f.id} href={`/families/${f.id}`} className="flex h-9 items-center gap-2 border border-ink px-3 text-body">
                  <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: f.gem }} />{f.name}
                </Link>
              ))}
            </div>
          )}
          <h2 className="mb-6 text-body font-normal text-soft normal-case tracking-normal" aria-live="polite">
            {r.products.length === 0 ? (
              <>No perfumes match &ldquo;{r.q}&rdquo;.</>
            ) : (
              <>{r.products.length}{r.products.length === 48 ? "+" : ""} results for &ldquo;{r.q}&rdquo;</>
            )}
          </h2>
          {r.products.length > 0 ? (
            <ProductGrid products={r.products} priority />
          ) : (
            <div className="border border-line px-6 py-16 text-center">
              <p className="text-title">We couldn&rsquo;t find that one</p>
              <p className="mx-auto mt-3 max-w-md text-body text-soft">
                Check the spelling, search by a note like oud or vanilla, or ask us to find it. We source designer perfumes on request.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Button asChild size="sm"><Link href={`/contact?topic=sourcing&q=${encodeURIComponent(r.q)}`}>Ask us to find it</Link></Button>
                <Button asChild size="sm" variant="secondary"><Link href="/finder">Take the scent quiz</Link></Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
