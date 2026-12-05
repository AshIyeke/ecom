import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { ProductPhoto } from "@/components/product/product-photo";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getBundles, type BundleView } from "@/lib/data/bundles";
import { getBrands, getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const H2 = "text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]";
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const CHECKS: { title: string; short: string; text: string }[] = [
  { title: "Batch code", short: "Batch code matched to the box", text: "Printed on the base and matched to the box." },
  { title: "Seal and wrap", short: "Seal and wrap intact", text: "The box arrives sealed and the wrap is tight." },
  { title: "Cap and sprayer", short: "Cap and sprayer", text: "The cap sits flush and the sprayer gives a fine mist." },
  { title: "Colour and scent", short: "Colour and scent compared", text: "Compared with a bottle we know is genuine." },
];
const isMist = (p: ProductView) => p.type === "body_mist" || p.type === "hair_mist";
const local = (url: string) => url.startsWith("/");

async function findBrand(slug: string) {
  return (await getBrands()).find((b) => b.slug === slug) ?? null;
}

export async function generateStaticParams() {
  return (await getBrands()).map((b) => ({ brand: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const b = await findBrand((await params).brand);
  if (!b) return {};
  return {
    title: `${b.name} perfume in Lagos`,
    description: b.intro?.slice(0, 155) ?? `Shop ${b.name} at Oud & Origin. Sealed bottles, same-day delivery in Lagos.`,
    alternates: { canonical: `/brands/${b.slug}` },
  };
}

function Photo({ p, sizes, priority, pad = "p-10" }: { p: ProductView | undefined; sizes: string; priority?: boolean; pad?: string }) {
  const img = p?.image;
  return (
    <span className="relative block size-full overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]">
      {img && <ProductPhoto src={img.url} alt="" fill priority={priority} sizes={sizes} className={local(img.url) ? "object-cover" : cn("object-contain mix-blend-multiply", pad)} />}
    </span>
  );
}

/** Brand page (Figma Kayali 270:1395 / phone 271:1408): hero, the brand's shelf, layering sets, four checks, more brands. */
export default async function BrandPage({ params, searchParams }: { params: Promise<{ brand: string }>; searchParams: SearchParams }) {
  const b = await findBrand((await params).brand);
  if (!b) notFound();
  const [brands, catalogue, sets] = await Promise.all([getBrands(), getCatalogue(), getBundles("layering")]);

  const mine = catalogue.filter((p) => p.brandSlug === b.slug);
  const mists = mine.filter(isMist).length;
  const kind = mists > mine.length - mists ? "body mists" : "perfumes";
  const inStock = mine.filter((p) => p.stock !== "sold_out" && p.fromPrice != null);
  // Full sizes only: a 3 ml sample would make "from" misleading.
  const fullPrices = mine.flatMap((p) => p.variants.filter((v) => !v.isSample && v.stock !== "sold_out" && v.price != null).map((v) => v.price!));
  const from = fullPrices.length ? Math.min(...fullPrices) : null;
  const sameSize = fullPrices.length > 0 && fullPrices.every((x) => x === from);

  // Hero photos: two in-stock bottles with photos, bestsellers first.
  const score = (p: ProductView) => (p.isBestseller ? 1000 - (p.bestsellerRank ?? 99) : 0) + (p.ratingCount ?? 0) + (local(p.image?.url ?? "") ? 0 : 1);
  const heroPair = inStock.filter((p) => p.image).sort((x, y) => score(y) - score(x)).slice(0, 2);

  // Sets that hold one of this brand's bottles.
  const brandSets = sets.filter((s) => s.items.some((i) => i.product.brandSlug === b.slug));

  // Other outside brands with a photo of their best bottle.
  const others = brands
    .filter((o) => o.slug !== b.slug && !o.is_own)
    .map((o) => ({ brand: o, product: catalogue.filter((p) => p.brandSlug === o.slug && p.image).sort((x, y) => score(y) - score(x))[0] }))
    .filter((x) => x.product)
    .slice(0, 4);

  const count = WORDS[mine.length]?.toLowerCase() ?? String(mine.length);
  const lede = b.is_own
    ? `Single-origin oud, numbered by batch and bottled for us. ${from ? `${count[0].toUpperCase()}${count.slice(1)} on the shelf now, from ${naira(from)}.` : ""}`
    : `${from ? `${count[0].toUpperCase()}${count.slice(1)} ${b.name} ${mine.length === 1 ? kind.replace(/s$/, "") : kind} on our shelf, ${sameSize ? `${naira(from)} each` : `from ${naira(from)}`}. ` : ""}Every bottle is checked by hand before it is sold, and same-day delivery covers most of Lagos.`;

  const hero = (
    <>
      <Breadcrumbs
        items={[b.is_own ? { href: "/our-perfumes", label: "Our perfumes" } : { href: "/designer-brands", label: "Designer brands" }, { href: "/brands", label: "Brands A to Z" }, { label: b.name }]}
        className="mb-0 px-4 py-3 lg:px-12 lg:py-4 [&_ol]:text-[11px] lg:[&_ol]:text-[12px]"
      />
      {/* 01 Hero (270:1419 / 271:1419 + 271:1422) */}
      <section className="flex flex-col-reverse lg:h-[680px] lg:flex-row">
        <div className="flex flex-col justify-center gap-4 bg-peach px-4 pt-7 pb-8 lg:w-1/2 lg:shrink-0 lg:gap-6 lg:pr-20 lg:pl-12">
          <p className={EYEBROW}>Brand · {b.is_own ? "Our own" : "Designer"}</p>
          <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[60px]">
            {b.name} {b.is_own ? "perfumes, made by us" : `${kind}, in stock in Lagos`}
          </h1>
          <p className="text-[15px] leading-[1.55] lg:text-[17px]">{lede}</p>
          <div className="flex flex-col gap-4 pt-0 lg:flex-row lg:items-center lg:gap-7 lg:pt-2">
            <a href="#shelf" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Shop {b.name}</a>
            <Link href={b.is_own ? "/about" : "/authenticity"} className={LINK}>{b.is_own ? "Our story" : "How we check designer bottles"}</Link>
          </div>
        </div>
        <div className="flex h-[280px] lg:h-auto lg:flex-1">
          {heroPair.length > 0 ? (
            heroPair.map((p, i) => (
              <div key={p.id} className="h-full flex-1">
                <Photo p={p} priority={i === 0} sizes="(min-width: 1024px) 25vw, 50vw" pad="p-6 lg:p-16" />
              </div>
            ))
          ) : (
            <div className="h-full flex-1 bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]" />
          )}
        </div>
      </section>
    </>
  );

  const tail = (
    <>
      {/* 03 Wear with ours (270:1466 / 271:1458) */}
      {brandSets.length > 0 && (
        <section aria-labelledby="sets-title" className="mt-12 bg-panel px-4 py-10 lg:mt-24 lg:px-12 lg:py-24">
          <div className="flex items-end justify-between gap-6">
            <h2 id="sets-title" className={H2}>{b.is_own ? "Layer our perfumes over a mist" : `Wear ${b.name} under our perfumes`}</h2>
            <Link href="/layering" className={cn(LINK, "hidden shrink-0 lg:inline")}>All layering sets</Link>
          </div>
          <p className="mt-3.5 max-w-[481px] text-[14px] leading-[1.5] lg:mt-8 lg:text-[15px]">
            {b.is_own ? "Pair one of our perfumes with a body mist underneath. Bought together, the set costs less." : `Pair a ${b.name} mist with one of our own perfumes. Bought together, the set costs less.`}
          </p>
          <ul className="mt-3.5 flex flex-col gap-3.5 lg:mt-8 lg:grid lg:grid-cols-4 lg:gap-4">
            {brandSets.slice(0, 4).map((s, i) => <SetCard key={s.slug} s={s} className={cn(i >= 2 && "max-lg:hidden")} />)}
          </ul>
          <Link href="/layering" className={cn(LINK, "mt-3.5 inline-block lg:hidden")}>All layering sets</Link>
        </section>
      )}

      {/* 04 How we check (270:1508 / 271:1480) */}
      {!b.is_own && (
        <section aria-labelledby="checks-title" className={cn("flex flex-col gap-4 bg-ink px-4 py-10 text-on-ink lg:gap-10 lg:px-12 lg:py-24", brandSets.length === 0 && "mt-12 lg:mt-24")}>
          <p className={cn(EYEBROW, "text-[#e2b38a]")}>Authentic, checked by hand</p>
          <h2 id="checks-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[44px]">Four checks on every {b.name} bottle</h2>
          <ol className="flex flex-col gap-4 lg:flex-row lg:gap-8">
            {CHECKS.map((c, i) => (
              <li key={c.title} className="flex items-baseline gap-3.5 lg:flex-1 lg:flex-col lg:gap-3 lg:border-t lg:border-white/22 lg:pt-[18px]">
                <span className="text-[20px] font-light text-[#e2b38a] lg:text-[32px]">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[14px] font-medium uppercase lg:hidden">{c.short}</span>
                <span className="hidden text-[16px] font-medium tracking-[0.02em] uppercase lg:block">{c.title}</span>
                <span className="hidden text-[14px] leading-[1.55] text-[#d8d2c8] lg:block">{c.text}</span>
              </li>
            ))}
          </ol>
          <Link href="/authenticity" className={cn(LINK, "hidden self-start lg:inline")}>Read our authenticity promise</Link>
        </section>
      )}

      {/* 05 More designer brands (270:1529 / 271:1495) */}
      {others.length > 0 && (
        <section aria-labelledby="more-title" className={cn("px-4 py-10 lg:px-12 lg:py-24", b.is_own && brandSets.length === 0 && "mt-12 lg:mt-24")}>
          <div className="flex items-end justify-between gap-6">
            <h2 id="more-title" className={H2}>{b.is_own ? "Designer brands we stock" : "More designer brands"}</h2>
            <Link href="/brands" className={cn(LINK, "hidden shrink-0 lg:inline")}>Brands A to Z</Link>
          </div>
          <ul className="mt-3 flex flex-col gap-3 lg:mt-8 lg:grid lg:grid-cols-4 lg:gap-4">
            {others.map(({ brand, product }) => (
              <li key={brand.slug}>
                <Link href={`/brands/${brand.slug}`} className="group flex items-center gap-3.5 border border-line pr-4 hover:border-ink lg:gap-4">
                  <span className="size-16 shrink-0 lg:size-24"><Photo p={product} sizes="96px" pad="p-2" /></span>
                  <span className="flex-1 text-[13px] font-bold tracking-[0.02em] uppercase lg:text-[14px]">{brand.name}</span>
                  <span aria-hidden className="text-[16px] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );

  return (
    <ShelfPage
      title={b.name}
      hero={hero}
      heading={`${b.name} on our shelf`}
      tail={tail}
      scope={{ brand: [b.slug] }}
      hide={["brand"]}
      searchParams={await searchParams}
      basePath={`/brands/${b.slug}`}
    />
  );
}

/** Set card (270:1472): two photos, name, set price with the struck full price; a row on the phone (271:1461). */
function SetCard({ s, className }: { s: BundleView; className?: string }) {
  const mist = s.items.find((i) => i.role === "mist")?.product;
  const perfume = s.items.find((i) => i.role === "perfume")?.product;
  return (
    <li className={className}>
      <Link href={`/layering/${s.slug}`} className="group flex items-center gap-3.5 bg-canvas lg:flex-col lg:items-stretch lg:gap-0">
        <span className="flex h-[90px] w-[120px] shrink-0 lg:h-[200px] lg:w-auto">
          <span className="flex-1"><Photo p={mist} sizes="(min-width: 1024px) 162px, 60px" pad="p-2 lg:p-6" /></span>
          <span className="flex-1"><Photo p={perfume} sizes="(min-width: 1024px) 162px, 60px" pad="p-2 lg:p-6" /></span>
        </span>
        <span className="flex min-w-0 flex-col gap-1.5 lg:gap-2 lg:px-[18px] lg:pt-[18px] lg:pb-5">
          <span className="text-[14px] font-light uppercase group-hover:underline lg:text-[16px]">{s.name}</span>
          <span className="flex items-baseline gap-2 lg:gap-2.5">
            <span className="tabular text-[14px] lg:text-[16px]">{naira(s.price)}</span>
            {s.listPrice && s.price && s.listPrice > s.price && <s className="tabular text-[11px] text-soft lg:text-[12px]">{naira(s.listPrice)}</s>}
          </span>
        </span>
      </Link>
    </li>
  );
}
