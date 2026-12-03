import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductDetail, getSimilar, type ProductDetail } from "@/lib/data/product";
import { getCatalogue } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { FamilyChip } from "@/components/ui/family-chip";
import { Stars } from "@/components/ui/stars";
import { Gallery } from "@/components/product/gallery";
import { BuyBox } from "@/components/product/buy-box";
import { WishlistButton } from "@/components/product/wishlist-button";
import { ReviewForm } from "@/components/product/review-form";
import { ProductCard, ProductGrid } from "@/components/product/product-card";
import { Section, SectionHeading } from "@/components/ui/section";
import { naira, shortDate } from "@/lib/format";

export const revalidate = 60;

export async function generateStaticParams() {
  // Pre-render our own perfumes and the bestsellers; the rest render on first visit.
  const all = await getCatalogue();
  return all.filter((p) => p.shelf === "own" || p.isBestseller).map((p) => ({ slug: p.slug }));
}

function fullName(p: ProductDetail) {
  return p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductDetail((await params).slug);
  if (!p) return {};
  const desc =
    p.seoDescription ??
    [p.hook, p.keyNotes.length ? `Notes of ${p.keyNotes.slice(0, 4).join(", ")}.` : null, p.fromPrice ? `From ${naira(p.fromPrice)}, same-day delivery in Lagos.` : null]
      .filter(Boolean)
      .join(" ");
  return {
    title: p.seoTitle ?? fullName(p),
    description: desc.slice(0, 160),
    alternates: { canonical: `/p/${p.slug}` },
    openGraph: { images: p.image ? [{ url: p.image.url }] : undefined },
  };
}

const NOTE_ROWS: { key: "top" | "heart" | "base"; label: string }[] = [
  { key: "top", label: "Top" },
  { key: "heart", label: "Heart" },
  { key: "base", label: "Base" },
];

const INTENSITY = ["", "Close to skin", "Noticed in a room", "Fills the room"];

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, settings] = await Promise.all([getProductDetail(slug), getSettings()]);
  if (!p) notFound();
  const similar = await getSimilar(p);
  const name = fullName(p);
  const sameDay = settings.delivery?.methods?.find((m) => m.id === "same-day");
  const hasPyramid = NOTE_ROWS.some((r) => p.notes[r.key]?.length);
  const hasNotes = hasPyramid || p.keyNotes.length > 0;
  const shelfCrumb = p.shelf === "own" ? { href: "/our-perfumes", label: "Our perfumes" } : p.type === "perfume" ? { href: "/designer-brands", label: "Designer brands" } : { href: "/body-mists", label: "Body mists" };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    sku: p.variants[0]?.sku,
    image: p.images.map((i) => i.url),
    description: p.story ?? p.hook ?? undefined,
    brand: { "@type": "Brand", name: p.shelf === "own" ? "Oud & Origin" : p.brandName },
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      price: v.price,
      priceCurrency: "NGN",
      availability: v.stock === "sold_out" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/p/${p.slug}`,
    })),
    ...(p.ratingCount > 0 && p.ratingAvg !== null
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount } }
      : {}),
  };

  return (
    <>
      <div className="px-edge pt-8 lg:pt-12">
        <Breadcrumbs items={[shelfCrumb, ...(p.shelf === "designer" ? [{ href: `/brands/${p.brandSlug}`, label: p.brandName }] : []), { label: p.displayName }]} />
      </div>

      <div className="px-edge grid gap-8 pb-section lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-16 xl:gap-24">
        <Gallery images={p.images} name={name} placeholder={p.number ?? "O&O"} />

        <div>
          <p className="text-eyebrow">
            {p.shelf === "own" ? (
              "Oud & Origin"
            ) : (
              <Link href={`/brands/${p.brandSlug}`} className="link-quiet">{p.brandName}</Link>
            )}
          </p>
          <div className="mt-3 flex items-start justify-between gap-4">
            <h1 className="text-pdp-name">{p.displayName}</h1>
            <WishlistButton productId={p.id} name={name} className="-mt-1 shrink-0" />
          </div>
          <p className="mt-2 text-body text-soft">{[p.collection, p.concentration].filter(Boolean).join(" · ")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {p.family && (
              <Link href={`/families/${p.family.id}`}>
                <FamilyChip name={p.family.name} gem={p.family.gem} />
              </Link>
            )}
            {p.ratingCount > 0 && (
              <a href="#reviews" className="link-quiet">
                <Stars value={p.ratingAvg} count={p.ratingCount} />
              </a>
            )}
          </div>
          {p.hook && <p className="text-body-lg mt-6">{p.hook}</p>}

          <div className="mt-8">
            <BuyBox productName={name} variants={p.variants} lowStockUnder={settings.orders?.low_stock_under ?? 5} />
          </div>

          <ul className="mt-6 flex flex-col gap-2 border-t border-line pt-6 text-body text-soft">
            {sameDay && (
              <li>
                <b className="font-medium text-ink">Same-day delivery in Lagos</b>, {naira(sameDay.fee_ngn)}, when you order by {settings.delivery.same_day_cutoff}.
              </li>
            )}
            <li>
              <b className="font-medium text-ink">{settings.samples?.free_per_order ?? 2} free samples</b> with every order, chosen at checkout.
            </li>
            <li>
              {p.shelf === "designer" ? "Sealed bottle, bought from the brand or its distributor. " : "Made in small batches in Lagos. "}
              <Link href="/returns" className="text-ink underline underline-offset-2">Returns</Link> within {settings.returns?.window_days ?? 14} days if unopened.
            </li>
          </ul>

          {p.harvest && (
            <div className="mt-8 bg-panel p-6">
              <p className="text-eyebrow">Origin · Batch · Harvest</p>
              <dl className="mt-4 grid grid-cols-3 gap-4">
                <div>
                  <dt className="text-meta font-normal text-soft">Origin</dt>
                  <dd className="mt-1 text-body font-medium">{p.harvest.region}, {p.harvest.country}</dd>
                </div>
                <div>
                  <dt className="text-meta font-normal text-soft">Batch</dt>
                  <dd className="tabular mt-1 text-body font-medium">{p.harvest.batch ?? p.number}</dd>
                </div>
                <div>
                  <dt className="text-meta font-normal text-soft">Harvest</dt>
                  <dd className="tabular mt-1 text-body font-medium">{p.harvest.harvestYear ?? "n/a"}</dd>
                </div>
              </dl>
              {(p.harvest.restedYears || p.harvest.bottles) && (
                <p className="mt-4 text-meta font-normal text-soft">
                  {[p.harvest.restedYears && `Rested ${p.harvest.restedYears} years`, p.harvest.bottles && `${p.harvest.bottles} bottles in this batch`, p.harvest.grower && `grown by ${p.harvest.grower}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          )}

          <div className="mt-8 border-t border-line">
            {hasNotes && (
              <details open className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-btn-sm">
                  Notes <span aria-hidden className="text-lg leading-none group-open:rotate-45 transition-transform">+</span>
                </summary>
                {!hasPyramid && <p className="pb-6 text-body-lg">{p.keyNotes.join(", ")}</p>}
                <dl className={hasPyramid ? "grid gap-3 pb-6" : "hidden"}>
                  {NOTE_ROWS.filter((r) => p.notes[r.key]?.length).map((r) => (
                    <div key={r.key} className="grid grid-cols-[72px_1fr] gap-4 text-body">
                      <dt className="text-soft">{r.label}</dt>
                      <dd>{p.notes[r.key]!.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
            {(p.story || p.nose) && (
              <details className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-btn-sm">
                  The story <span aria-hidden className="text-lg leading-none group-open:rotate-45 transition-transform">+</span>
                </summary>
                <div className="pb-6 text-body-lg">
                  {p.story && <p>{p.story}</p>}
                  {p.nose && <p className="mt-3 text-body text-soft">Perfumer: {p.nose}</p>}
                </div>
              </details>
            )}
            {(p.heatNote || p.intensity || p.occasions.length > 0 || p.seasons.length > 0) && (
              <details className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-btn-sm">
                  How it wears <span aria-hidden className="text-lg leading-none group-open:rotate-45 transition-transform">+</span>
                </summary>
                <div className="flex flex-col gap-2 pb-6 text-body">
                  {p.heatNote && <p>{p.heatNote}</p>}
                  {p.intensity && <p><span className="text-soft">Strength:</span> {INTENSITY[p.intensity]}</p>}
                  {p.occasions.length > 0 && <p><span className="text-soft">Good for:</span> {p.occasions.join(", ")}</p>}
                  {p.seasons.length > 0 && <p><span className="text-soft">Best in:</span> {p.seasons.join(", ")}</p>}
                </div>
              </details>
            )}
            {(p.ingredients || p.allergens) && (
              <details className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-btn-sm">
                  Ingredients <span aria-hidden className="text-lg leading-none group-open:rotate-45 transition-transform">+</span>
                </summary>
                <div className="pb-6 text-body text-soft">
                  {p.ingredients && <p>{p.ingredients}</p>}
                  {p.allergens && <p className="mt-2">Allergens: {p.allergens}</p>}
                </div>
              </details>
            )}
          </div>
        </div>
      </div>

      {p.layersWith.length > 0 && (
        <Section panel>
          <SectionHeading eyebrow="Layer it with" title="Wear them together" href="/layering" linkLabel="All layering sets" />
          {p.layeringTip && <p className="text-body-lg -mt-4 mb-8 max-w-2xl text-soft">{p.layeringTip}</p>}
          <ul className="grid-products">
            {p.layersWith.map(({ product, note }) => (
              <li key={product.id}>
                <ProductCard product={product} />
                {note && <p className="mt-2 text-meta font-normal text-soft">{note}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="reviews">
        <SectionHeading eyebrow="Reviews" title={p.ratingCount ? `${p.ratingAvg?.toFixed(1)} from ${p.ratingCount} ${p.ratingCount === 1 ? "review" : "reviews"}` : "No reviews yet"} />
        {p.reviews.length === 0 ? (
          <p className="text-body-lg max-w-xl text-soft">Be the first to say how it wears.</p>
        ) : (
          <ul className="grid gap-6 lg:grid-cols-2">
            {p.reviews.map((r) => (
              <li key={r.id} className="border border-line p-6">
                <div className="flex items-center justify-between">
                  <Stars value={r.stars} />
                  <span className="text-meta font-normal text-soft">{shortDate(r.createdAt)}</span>
                </div>
                {r.title && <h3 className="mt-4 text-body-lg font-medium">{r.title}</h3>}
                {r.body && <p className="mt-2 text-body">{r.body}</p>}
                {(r.longevity || r.projection || r.season) && (
                  <p className="mt-4 text-meta font-normal text-soft">
                    {[r.longevity && `Lasts ${r.longevity}`, r.projection, r.season && `Worn in ${r.season}`].filter(Boolean).join(" · ")}
                  </p>
                )}
                <p className="mt-4 text-meta">
                  {r.author ?? "A customer"}
                  {r.verified && <span className="ml-2 text-sage">Verified buyer</span>}
                </p>
                {r.staffReply && (
                  <div className="mt-4 border-l-2 border-ink pl-4 text-body text-soft">
                    <p className="text-meta text-ink">Oud &amp; Origin replied</p>
                    <p className="mt-1">{r.staffReply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <ReviewForm productId={p.id} productName={name} />
      </Section>

      {similar.length > 0 && (
        <Section panel>
          <SectionHeading eyebrow="You might also like" title="Similar perfumes" />
          <ProductGrid products={similar} />
        </Section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
