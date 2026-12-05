import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductDetail, getSimilar, type ProductDetail } from "@/lib/data/product";
import { getCatalogue } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Gem } from "@/components/ui/gem";
import { Stars } from "@/components/ui/stars";
import { PdpPhotos } from "@/components/product/pdp-photos";
import { BuyBox } from "@/components/product/buy-box";
import { WearWith } from "@/components/product/wear-with";
import { DetailTabs } from "@/components/product/detail-tabs";
import { WishlistButton } from "@/components/product/wishlist-button";
import { ReviewForm } from "@/components/product/review-form";
import { ProductCard } from "@/components/product/product-card";
import { HarvestStamp } from "@/components/brand/harvest-stamp";
import { HashtagBand } from "@/components/content/hashtag-band";
import { noteGem, notePhotos } from "@/lib/note-photos";
import { clock, naira, shortDate, sizeLabel } from "@/lib/format";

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
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const CHECKS: [string, string][] = [
  ["Batch code", "The code on the bottle matches the one on the box."],
  ["Seal and wrap", "The box arrives sealed in its original film."],
  ["Cap and sprayer", "Fit, weight and finish match the brand’s own."],
  ["Colour and scent", "We compare each new delivery against a known bottle."],
];
const TYPE_LABEL: Record<string, string> = { body_mist: "Body mist", hair_mist: "Hair mist", sample: "Sample", set: "Set", gift_box: "Gift box" };

/** One accordion row (Figma "Row · How to wear"): 14 px caps, › turns down when open, ink rule under. */
function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-ink">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[14px] tracking-[0.02em] uppercase [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-[20px] leading-none font-light transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="flex flex-col gap-2 pb-5 text-[13px] leading-[1.6]">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, settings] = await Promise.all([getProductDetail(slug), getSettings()]);
  if (!p) notFound();
  const similar = await getSimilar(p);
  const name = fullName(p);
  const own = p.shelf === "own";
  const sameDay = settings.delivery?.methods?.find((m) => m.id === "same-day");
  const cutoff = clock(settings.delivery?.same_day_cutoff);
  const samples = settings.samples?.free_per_order ?? 2;
  const hasPyramid = NOTE_ROWS.some((r) => p.notes[r.key]?.length);
  const photos = notePhotos([...p.keyNotes, ...NOTE_ROWS.flatMap((r) => p.notes[r.key] ?? [])]);
  const shelfCrumb = own ? { href: "/our-perfumes", label: "Our perfumes" } : p.type === "perfume" ? { href: "/designer-brands", label: "Designer brands" } : { href: "/body-mists", label: "Body mists" };
  const kind = p.type === "perfume" ? p.concentration : TYPE_LABEL[p.type];
  const mood = [...(p.family?.name.split(" & ") ?? []), p.intensity ? INTENSITY[p.intensity] : null].filter(Boolean);
  const fullSizes = p.variants.filter((v) => !v.isSample);
  const allSoldOut = p.variants.length > 0 && p.variants.every((v) => v.stock === "sold_out");
  const batch = own ? (p.harvest?.batch ?? p.number) : null;
  const soldOutText = batch
    ? `Batch ${batch} has sold out. Leave your email and hear first when it is back on the shelf. One message, no newsletter.`
    : "This size has sold out. Leave your email and hear first when it is back on the shelf. One message, no newsletter.";
  const sizeChip = own
    ? { label: "See our bottles", href: "#details" }
    : { label: fullSizes.length === 1 ? "One size" : `${WORDS[fullSizes.length] ?? fullSizes.length} sizes`, href: "#details" };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    sku: p.variants[0]?.sku,
    image: p.images.map((i) => i.url),
    description: p.story ?? p.hook ?? undefined,
    brand: { "@type": "Brand", name: own ? "Oud & Origin" : p.brandName },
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

  const familyChip = p.family && (
    <Link href={`/families/${p.family.id}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink bg-canvas px-2.5 py-[5px] text-[11px] leading-none hover:bg-panel">
      <Gem color={p.family.gem} className="h-[9.6px] w-3" />
      {p.family.name}
    </Link>
  );

  const designerAbout = `${p.displayName} is ${p.collection ? `part of ${p.brandName}’s ${p.collection} line` : `by ${p.brandName}`}. We sell it exactly as the brand makes it, in its sealed box, and check every bottle by hand before it reaches the shelf.`;

  const about = own ? (
    <>
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] font-light">
        {own && p.harvest ? (
          <span><b className="font-medium uppercase">Batch:</b> {p.harvest.batch ?? p.number}{p.harvest.bottles ? ` of ${p.harvest.bottles} bottles` : ""}</span>
        ) : (
          <span><b className="font-medium uppercase">Brand:</b> <Link href={`/brands/${p.brandSlug}`} className="underline-offset-2 hover:underline">{p.brandName}</Link></span>
        )}
        {p.nose ? <span><b className="font-medium uppercase">Nose:</b> {p.nose}</span> : kind ? <span><b className="font-medium uppercase">Type:</b> {kind}</span> : null}
      </p>
      <div className="flex flex-col gap-3 pt-5 text-[13px] leading-[1.6]">
        {p.story ? <p>{p.story}</p> : p.hook ? <p>{p.hook}</p> : null}
      </div>
    </>
  ) : (
    <>
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] font-medium uppercase">
        <span>Brand: <Link href={`/brands/${p.brandSlug}`} className="underline-offset-2 hover:underline">{p.brandName}</Link>{p.collection ? `, ${p.collection}` : ""}</span>
        {kind && <span>{p.type === "perfume" ? "Concentration" : "Type"}: {kind}</span>}
      </p>
      <div className="flex flex-col gap-3 pt-5 text-[13px] leading-[1.6]">
        {(p.story ?? p.hook) && <p>{p.story ?? p.hook}</p>}
        <p>{designerAbout}</p>
      </div>
    </>
  );

  // Designer third tab (Figma 248:1137): the brand's own words and where to read more.
  const fromBrand = (
    <div className="flex flex-col gap-4 text-[13px] leading-[1.6]">
      {p.brandIntro ? <p>{p.brandIntro}</p> : <p>{p.brandName} makes this perfume; the notes and description come from the brand.</p>}
      {p.officialUrl && (
        <p>
          <a href={p.officialUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {p.displayName} on the {p.brandName} site
          </a>
        </p>
      )}
      <p>
        <Link href={`/brands/${p.brandSlug}`} className="underline underline-offset-2">Everything we stock from {p.brandName}</Link>
      </p>
    </div>
  );

  const notes = hasPyramid ? (
    <dl className="grid gap-3 text-[13px] leading-[1.6]">
      {NOTE_ROWS.filter((r) => p.notes[r.key]?.length).map((r) => (
        <div key={r.key} className="grid grid-cols-[72px_1fr] gap-4">
          <dt className="font-medium uppercase">{r.label}</dt>
          <dd>{p.notes[r.key]!.join(", ")}</dd>
        </div>
      ))}
    </dl>
  ) : (
    <p className="text-[13px] leading-[1.6]">{p.keyNotes.length ? p.keyNotes.join(", ") : "We are writing up the notes for this one."}</p>
  );

  const bottles = (
    <div className="flex flex-col gap-4 text-[13px] leading-[1.6]">
      <p>
        {own
          ? `Made in small batches in Lagos${p.harvest ? `, from one ${p.harvest.region} harvest${p.harvest.restedYears ? ` rested ${p.harvest.restedYears} years` : ""}` : ""}.`
          : "Sealed bottle, bought from the brand or its distributor."}
      </p>
      {p.variants.length > 0 && (
        <ul className="flex flex-col border-t border-line">
          {p.variants.map((v) => (
            <li key={v.id} className="flex justify-between border-b border-line py-2.5">
              <span>{v.isSample ? `${sizeLabel(v.sizeMl)} sample` : sizeLabel(v.sizeMl) || v.label}</span>
              <span className="tabular font-semibold">{naira(v.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const howToWear = [
    p.heatNote,
    p.intensity ? `Strength: ${INTENSITY[p.intensity]}.` : null,
    p.occasions.length ? `Good for ${p.occasions.join(", ")}.` : null,
    p.seasons.length ? `Best in ${p.seasons.join(", ")}.` : null,
    p.layeringTip,
  ].filter(Boolean) as string[];

  return (
    <>
      <div className="sr-only">
        <Breadcrumbs items={[shelfCrumb, ...(own ? [] : [{ href: `/brands/${p.brandSlug}`, label: p.brandName }]), { label: p.displayName }]} />
      </div>

      {/* 01 Hero (Figma Product v5 168:2640 / phone 170:2654 + 170:2671) */}
      <section className="relative lg:flex">
        <div className="relative lg:w-1/2 lg:shrink-0">
          <PdpPhotos images={p.images} name={name} mark={p.number ?? "O&O"}>
            <WishlistButton productId={p.id} name={name} className="absolute top-3.5 left-3.5 z-10" />
            {p.family && <div className="absolute top-3.5 right-3.5 z-10 lg:hidden">{familyChip}</div>}
            {allSoldOut && (
              <span className="absolute top-4 left-16 z-10 bg-ink px-3 py-2 text-[11px] font-medium tracking-[0.05em] text-on-ink uppercase lg:top-8">Sold out</span>
            )}
          </PdpPhotos>
          {own && p.harvest && (
            <HarvestStamp
              origin={p.harvest.region}
              batch={p.harvest.batch ?? p.number ?? ""}
              year={p.harvest.harvestYear}
              size={[120, 192]}
              className="pointer-events-none absolute bottom-4 left-3.5 z-10 rotate-[8deg] drop-shadow-[0_6px_18px_rgba(138,64,36,0.18)] lg:top-[108px] lg:right-[-81px] lg:bottom-auto lg:left-auto"
            />
          )}
        </div>

        <div className="px-4 pt-6 pb-10 lg:flex-1 lg:px-[clamp(48px,9vw,130px)] lg:pt-11 lg:pb-16">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[12px] text-soft lg:text-[13px]">
              {own ? (
                <>Our own perfumes · {p.collection ?? "Harvest line"}</>
              ) : (
                <>
                  <Link href={shelfCrumb.href} className="hover:text-ink">{shelfCrumb.label}</Link> · <Link href={`/brands/${p.brandSlug}`} className="hover:text-ink">{p.brandName}</Link>
                </>
              )}
            </p>
            <div className="hidden lg:block">{familyChip}</div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2.5 lg:gap-3 lg:pt-[22px]">
            <h1 className="text-[24px] leading-tight font-light tracking-[0.02em] uppercase lg:text-[32px]">{name}</h1>
            <div className="flex items-center justify-between gap-4">
              <p className="text-[12px] whitespace-pre-wrap lg:text-[13px]">{mood.join("  •  ") || kind}</p>
              {p.fromPrice !== null && (
                <p className="tabular shrink-0 text-[14px] font-semibold lg:text-[15px]">
                  {fullSizes.length > 1 && <span className="mr-1 font-normal text-soft">From</span>}
                  {naira(p.fromPrice)}
                </p>
              )}
            </div>
            {p.ratingCount > 0 && (
              <a href="#reviews" className="self-start hover:opacity-80">
                <Stars value={p.ratingAvg} count={p.ratingCount} />
              </a>
            )}
          </div>

          <BuyBox
            productName={name}
            variants={p.variants}
            lowStockUnder={settings.orders?.low_stock_under ?? 5}
            thumb={p.image?.url ?? null}
            delivery={sameDay && cutoff ? `Same-day delivery in Lagos when you order by ${cutoff}` : null}
            samples={`${WORDS[samples] ?? samples} free samples go in every bag.`}
            sizeChip={sizeChip}
            authentic={!own}
            soldOutText={soldOutText}
          />

          {p.keyNotes.length > 0 && (
            <div className="flex flex-col gap-3 pt-6 lg:gap-3.5 lg:pt-7">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-medium tracking-[0.04em] uppercase">Key notes</h2>
                <a href="#notes" className="inline-flex items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-[11px] text-soft hover:text-ink">
                  <span aria-hidden className="size-[11px] rounded-full border border-current" /> {own ? "Our key notes" : "From the brand"}
                </a>
              </div>
              <ul className="flex flex-wrap gap-2">
                {p.keyNotes.map((n) => (
                  <li key={n} className="inline-flex items-center gap-1.5 rounded-full border border-ink px-3 py-1.5 text-[12px] leading-none">
                    <Gem color={noteGem(n, p.family?.gem)} className="h-[9.6px] w-3" />
                    {n.charAt(0).toUpperCase() + n.slice(1)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <WearWith products={p.layersWith.map((l) => l.product)} />
        </div>
      </section>

      {/* 02 About and details (169:2649 / phone 170:2735 + 170:2746) */}
      <section id="details" className="scroll-mt-24 border-t border-line lg:flex">
        {!own ? (
          <div id="checks" className="flex scroll-mt-24 flex-col gap-6 px-4 py-10 lg:w-1/2 lg:shrink-0 lg:gap-7 lg:border-r lg:border-line lg:px-12 lg:py-16">
            <h2 className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">How we check this bottle</h2>
            <ol className="flex flex-col border-b border-line">
              {CHECKS.map(([title, text], i) => (
                <li key={title} className="flex gap-5 border-t border-line py-4">
                  <span className="tabular text-[13px] text-caramel">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex flex-col gap-1">
                    <span className="text-[13px] font-medium tracking-[0.03em] uppercase">{title}</span>
                    <span className="text-[14px] text-soft lg:text-[15px]">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link href="/authenticity" className="self-start text-[13px] font-medium tracking-[0.03em] uppercase underline underline-offset-2">Read about authenticity</Link>
          </div>
        ) : (
        <div className="flex flex-col gap-4 py-8 lg:w-1/2 lg:shrink-0 lg:gap-7 lg:border-r lg:border-line lg:px-12 lg:py-16">
          {photos.length > 0 && (
            <ul className="flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] lg:flex-wrap lg:gap-[9.6px] lg:px-0">
              {photos.map((ph) => (
                <li key={ph.label} className="relative size-28 shrink-0 lg:size-24">
                  <Image src={ph.src} alt={ph.label} fill sizes="112px" placeholder="blur" className="object-cover" />
                </li>
              ))}
            </ul>
          )}
          <p className="px-4 text-[13px] lg:px-0">
            Not sure where to start? <Link href="/finder" className="underline underline-offset-2">Take the scent quiz.</Link>
          </p>
        </div>
        )}
        <div className="px-4 pt-1 pb-10 lg:flex-1 lg:px-12 lg:py-16">
          <DetailTabs
            tabs={[
              { id: "about", label: "About", content: about },
              { id: "notes", label: "Notes", content: notes },
              own ? { id: "bottles", label: "Our bottles", content: bottles } : { id: "brand", label: "From the brand", content: fromBrand },
            ]}
          />
          <div className="mt-8 border-t border-ink lg:mt-12">
            {howToWear.length > 0 && (
              <Row title="How to wear">
                {howToWear.map((t) => <p key={t}>{t}</p>)}
              </Row>
            )}
            {(p.ingredients || p.allergens) && (
              <Row title="Ingredients">
                {p.ingredients && <p>{p.ingredients}</p>}
                {p.allergens && <p className="text-soft">Allergens: {p.allergens}</p>}
              </Row>
            )}
            <Row title="Delivery & returns">
              {sameDay && <p>Same-day delivery in Lagos, {naira(sameDay.fee_ngn)}, when you order by {cutoff}. <Link href="/delivery" className="underline underline-offset-2">All delivery options</Link></p>}
              <p>{WORDS[samples] ?? samples} free samples with every order, chosen at checkout.</p>
              <p>
                {own ? "Made in small batches in Lagos. " : "Sealed bottle, bought from the brand or its distributor. "}
                <Link href="/returns" className="underline underline-offset-2">Returns</Link> within {settings.returns?.window_days ?? 14} days if unopened.
              </p>
            </Row>
          </div>
        </div>
      </section>

      {/* 03 You might also like (169:2684 / phone swipe 170:2768) */}
      {similar.length > 0 && (
        <section className="flex flex-col gap-6 border-t border-line py-12 lg:gap-10 lg:px-12 lg:py-28">
          <h2 className="px-4 text-h2 lg:px-0">You might also like...</h2>
          <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none] lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0">
            {similar.slice(0, 4).map((s) => (
              <li key={s.id} className="w-[68%] shrink-0 snap-start lg:w-auto lg:[&:nth-child(4)]:hidden">
                <ProductCard product={s} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 04 Customer reviews (169:2732) */}
      <section id="reviews" className="flex scroll-mt-24 flex-col items-center gap-6 border-t border-line px-4 pt-12 pb-14 text-center lg:px-12 lg:pt-20 lg:pb-[88px]">
        <h2 className="text-[18px] font-semibold tracking-[0.02em] uppercase lg:text-[20px]">Customer reviews</h2>
        {p.reviews.length === 0 ? (
          <p className="max-w-[560px] text-[14px] text-soft">
            No reviews yet.{own && p.isNew && p.harvest?.batch ? ` Batch ${p.harvest.batch} is new, and` : ""} {own && p.isNew ? "we" : "We"} ask for reviews ten days after delivery.
          </p>
        ) : (
          <>
            {p.ratingAvg !== null && <Stars value={p.ratingAvg} count={p.ratingCount} />}
            <ul className="grid w-full max-w-[1040px] gap-4 text-left lg:grid-cols-2 lg:gap-6">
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
          </>
        )}
        <div className="w-full max-w-xl text-left [&>button]:mx-auto [&>button]:mt-0 [&>button]:flex">
          <ReviewForm productId={p.id} productName={name} />
        </div>
      </section>

      {/* 05 Hashtag and promises */}
      <HashtagBand samples={samples} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
