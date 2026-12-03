import type { Metadata } from "next";
import Link from "next/link";
import { getBrands, getCatalogue } from "@/lib/data/catalogue";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = {
  title: "Brands A to Z",
  description: "Every brand at Oud & Origin, from our own house to Tom Ford, Creed, Amouage and Kayali.",
  alternates: { canonical: "/brands" },
};

export default async function Brands() {
  const [brands, catalogue] = await Promise.all([getBrands(), getCatalogue()]);
  const counts = new Map<string, number>();
  catalogue.forEach((p) => counts.set(p.brandSlug, (counts.get(p.brandSlug) ?? 0) + 1));
  const byLetter = new Map<string, typeof brands>();
  for (const b of brands.filter((x) => counts.get(x.slug))) {
    const l = /[a-z]/i.test(b.name[0]) ? b.name[0].toUpperCase() : "#";
    byLetter.set(l, [...(byLetter.get(l) ?? []), b]);
  }

  return (
    <div className="px-edge pt-8 pb-section lg:pt-12">
      <Breadcrumbs items={[{ label: "Brands" }]} />
      <h1 className="text-h2">Brands A to Z</h1>
      <nav aria-label="Jump to letter" className="mt-8 flex flex-wrap gap-1">
        {[...byLetter.keys()].map((l) => (
          <a key={l} href={`#letter-${l}`} className="flex size-10 items-center justify-center border border-line text-btn-sm hover:border-ink">{l}</a>
        ))}
      </nav>
      <div className="mt-10 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        {[...byLetter.entries()].map(([l, list]) => (
          <section key={l} id={`letter-${l}`} className="scroll-mt-24">
            <h2 className="text-eyebrow border-b border-line pb-3">{l}</h2>
            <ul className="mt-3">
              {list.map((b) => (
                <li key={b.slug}>
                  <Link href={`/brands/${b.slug}`} className="flex items-baseline justify-between py-2.5 text-body-lg hover:underline">
                    <span>{b.name}{b.is_own && <span className="ml-2 text-meta text-caramel">Our house</span>}</span>
                    <span className="tabular text-meta font-normal text-soft">{counts.get(b.slug)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
