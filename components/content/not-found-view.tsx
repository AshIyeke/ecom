import Image from "next/image";
import Link from "next/link";
import { applyFilters, getCatalogue } from "@/lib/data/catalogue";
import { ProductCard } from "@/components/product/product-card";

const SHELVES = [
  ["/our-perfumes", "Our own perfumes"],
  ["/designer-brands", "Designer brands"],
  ["/body-mists", "Body mists"],
  ["/discovery", "Discovery set"],
] as const;

/** 404 (Figma 242:964 / 243:977): peach split with search and shelf links, then "Popular this week". */
export async function NotFoundView() {
  const popular = await getCatalogue()
    .then((c) => applyFilters(c, { sort: "bestselling", inStock: true }, []).slice(0, 4))
    .catch(() => []);
  return (
    <>
      <section className="flex flex-col-reverse lg:min-h-150 lg:flex-row">
        <div className="flex flex-col justify-center gap-5 bg-peach px-4 py-10 lg:w-1/2 lg:gap-6 lg:py-18 lg:pr-18 lg:pl-12">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Error 404</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">We could not find that page</h1>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">The link may be old, or the page may have moved. Search the shop, or start from one of the shelves below.</p>
          <form action="/search" role="search" className="flex flex-col gap-3 pt-2 sm:flex-row sm:gap-0">
            <label htmlFor="nf-q" className="sr-only">Search perfumes and brands</label>
            <input id="nf-q" name="q" type="search" placeholder="Search perfumes and brands" className="h-[52px] w-full min-w-0 border border-ink bg-canvas px-5 text-[15px] placeholder:text-soft sm:flex-1" />
            <button type="submit" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Search</button>
          </form>
          <nav aria-label="Shelves" className="flex flex-col lg:flex-row lg:flex-wrap lg:gap-x-7 lg:gap-y-3 lg:pt-3">
            {SHELVES.map(([href, label]) => (
              <Link key={href} href={href} className="flex items-center justify-between border-b border-ink/20 py-3.5 text-[12px] font-medium tracking-[0.03em] uppercase lg:border-0 lg:py-0 lg:text-[13px] lg:underline lg:underline-offset-2">
                {label}
                <span aria-hidden className="text-[16px] lg:hidden">→</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
          <Image src="/images/about/incense-smoke.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>
      {popular.length > 0 && (
        <section aria-labelledby="popular" className="px-4 py-12 lg:px-12 lg:py-24">
          <div className="mb-6 flex items-end justify-between gap-6 lg:mb-10">
            <h2 id="popular" className="text-h2">Popular this week</h2>
            <Link href="/shop" className="text-link shrink-0">Shop all perfumes</Link>
          </div>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-5 lg:grid-cols-4 lg:gap-6">
            {popular.map((p) => (
              <li key={p.id}><ProductCard product={p} /></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
