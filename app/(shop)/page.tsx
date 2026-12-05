import Image from "next/image";
import Link from "next/link";
import { getCatalogue, getFamilies, getHarvests, getBrands, applyFilters } from "@/lib/data/catalogue";
import { getBundles } from "@/lib/data/bundles";
import { getSettings } from "@/lib/data/settings";
import { getShopper } from "@/lib/data/shopper";
import { profileSentence, rankFinder } from "@/lib/domain/finder";
import { ProductCard } from "@/components/product/product-card";
import { AddBundleButton } from "@/components/product/add-bundle";
import { Gem } from "@/components/ui/gem";
import { HeroEnter } from "@/components/motion/motion-provider";
import { naira } from "@/lib/format";
import { JsonLd } from "@/components/content/json-ld";
import { HashtagBand } from "@/components/content/hashtag-band";
import { cn } from "@/lib/utils";

import heroBottle from "@/public/images/home/hero-smoked-agarwood.webp";
import harvestStamp from "@/public/images/home/harvest-stamp-07.png";
import layeringMist from "@/public/images/home/layering-vanilla-28.jpg";
import layeringNo7 from "@/public/images/home/layering-no-7.jpg";
import shelfOwn from "@/public/images/home/shelf-our-perfumes.jpg";
import shelfDesigner from "@/public/images/home/shelf-designer-brands.jpg";
import harvestPhoto from "@/public/images/home/harvest-incense.jpg";
import discoveryPhoto from "@/public/images/home/discovery-vials.jpg";
import { FAMILY_PHOTOS } from "@/lib/family-photos";

export const metadata = { alternates: { canonical: "/" } };
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const revalidate = 60;

const HERO_SLUG = "smoked-agarwood-07";
const LAYERING_SLUG = "vanilla-smoked";
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Caps link with an underline (Figma "Shop all", "Take the scent quiz"). */
function CapsLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return <Link href={href} className={cn("text-link shrink-0", className)}>{children}</Link>;
}

const priceBar = "flex h-[52px] items-center bg-ink text-on-ink transition-colors hover:bg-[#33332f]";
const outlineBtn = "flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg text-ink transition-colors hover:bg-ink hover:text-on-ink";

/** Figma: Storefront · Home v6 (desktop 181:343, phone 183:364). */
export default async function Home() {
  const [catalogue, families, harvests, brands, layering, discovery, settings, shopper] = await Promise.all([
    getCatalogue(),
    getFamilies(),
    getHarvests(),
    getBrands(),
    getBundles("layering"),
    getBundles("discovery_fixed"),
    getSettings(),
    getShopper().catch(() => null),
  ]);
  const hero = catalogue.find((p) => p.slug === HERO_SLUG) ?? applyFilters(catalogue, { shelf: "own" }, [])[0];
  const heroPrice = hero?.variants.find((v) => !v.isSample)?.price ?? hero?.fromPrice ?? null;
  const bestsellers = applyFilters(catalogue, { sort: "bestselling", inStock: true }, []).filter((p) => p.isBestseller).slice(0, 4);
  const set = layering.find((b) => b.slug === LAYERING_SLUG) ?? layering[0];
  const mist = set?.items.find((i) => i.role === "mist");
  const perfume = set?.items.find((i) => i.role === "perfume");
  const house = discovery[0];
  // Signed in with a scent profile: three picks from the Finder's scoring (Figma 337:2302 / 338:2266).
  const answers = shopper?.answers ?? null;
  const ranked = answers ? rankFinder(catalogue, answers) : null;
  const picks = ranked?.top ? [ranked.top, ...ranked.alternates] : [];
  // Bottled batches, oldest first (Figma ledger: 07 Assam 2019 · 11 Pursat 2020 · 02 Kano 2021).
  const batches = harvests
    .filter((h) => h.batch && h.status === "bottled")
    .sort((a, b) => (a.harvest_year ?? 0) - (b.harvest_year ?? 0))
    .slice(0, 3);
  const stocked = brands.filter((b) => !b.is_own).slice(0, 8);
  const samples = settings.samples?.free_per_order ?? 2;
  const heroNumber = hero?.number ? String(Number(hero.number)) : null;
  // "Vanilla | 28" reads as "Vanilla 28 body mist" in a sentence.
  const mistName = mist ? `${mist.product.displayName.replace(" | ", " ")}${mist.product.type === "body_mist" ? " body mist" : ""}` : "";

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Store",
            name: "Oud & Origin",
            url: SITE,
            description: "Perfume house in Lagos: our own single-origin oud perfumes and designer brands.",
            currenciesAccepted: "NGN",
            paymentAccepted: "Card, bank transfer, USSD",
            address: { "@type": "PostalAddress", streetAddress: settings.atelier?.address, addressLocality: "Lagos", addressCountry: "NG" },
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Oud & Origin",
            url: SITE,
            potentialAction: { "@type": "SearchAction", target: `${SITE}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
          },
        ]}
      />

      {/* 01 Hero: peach, bottle photo right with a peach glow over its left edge, harvest stamp. */}
      <section className="relative overflow-hidden bg-peach lg:h-[788px]">
        <div className="relative h-[420px] overflow-hidden lg:absolute lg:inset-0 lg:h-auto">
          {/* Phone: 560 × 700 frame centred, 150 px above the top. Desktop: 1000 px square from x 560 at 1440, 110 px above. */}
          <div className="absolute top-[-150px] left-1/2 h-[700px] w-[560px] -translate-x-1/2 lg:top-[-110px] lg:left-[calc(50%-160px)] lg:size-[1000px] lg:translate-x-0">
            <Image
              src={heroBottle}
              alt={hero ? `${hero.displayName}, a bottle of our own perfume` : ""}
              priority
              fill
              sizes="(min-width: 1024px) 1000px, 560px"
              className="object-cover"
            />
          </div>
          <div aria-hidden className="absolute inset-0 hidden bg-[linear-gradient(90deg,#fbe7d2_0%,#fbe7d2_41%,rgba(251,231,210,0.6)_47%,rgba(251,231,210,0)_55%)] lg:block" />
          <Image
            src={harvestStamp}
            alt="Harvest stamp: Assam, batch 07, harvest 2019"
            sizes="(min-width: 1024px) 230px, 136px"
            className="absolute top-[280px] right-px w-[136px] lg:top-[470px] lg:right-auto lg:left-[calc(50%+431px)] lg:w-[230px]"
          />
        </div>
        <HeroEnter className="relative flex flex-col gap-3.5 px-4 pt-7 pb-10 lg:absolute lg:top-[274px] lg:left-12 lg:w-[660px] lg:gap-[22px] lg:p-0">
          <p data-hero-part className="text-eyebrow">Perfume shop in Lagos</p>
          <h1 data-hero-part className="text-[30px] leading-[1.1] font-light tracking-[0.01em] uppercase lg:text-[52px] lg:leading-[1.05]">
            {hero?.displayName ?? "Our own perfumes"}
          </h1>
          <p data-hero-part className="text-body lg:w-[480px] lg:text-[16px] lg:leading-[1.55]">
            Our new perfume, from one {hero ? "Assam" : "single"} harvest and made in Lagos. We also stock the designer brands you already wear.
          </p>
          <div data-hero-part className="flex flex-col gap-3.5 lg:mt-2.5 lg:flex-row lg:gap-3">
            {hero && (
              <Link href={`/p/${hero.slug}`} className={cn(priceBar, "justify-between px-5 lg:justify-start lg:gap-8 lg:px-7")}>
                {heroPrice !== null && <span className="tabular text-[13px] font-semibold">{naira(heroPrice)}</span>}
                <span className="text-btn-lg">{heroNumber ? `Shop No. ${heroNumber}` : "Shop now"}</span>
              </Link>
            )}
            <Link href="/our-perfumes" className={outlineBtn}>Shop all perfumes</Link>
          </div>
        </HeroEnter>
      </section>

      {/* 02 Picked for you (signed in with a scent profile) */}
      {answers && picks.length > 0 && (
        <section aria-labelledby="picked-title" className="flex flex-col gap-4 py-12 lg:flex-row lg:gap-6 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-3.5 px-4 lg:w-[318px] lg:shrink-0 lg:gap-4 lg:px-0">
            <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">From your scent profile</p>
            <h2 id="picked-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">
              Picked for you{shopper?.firstName ? `, ${shopper.firstName}` : ""}
            </h2>
            <p className="text-[14px] leading-[1.55] text-soft">
              {profileSentence(answers)} {picks.length === 1 ? "This one fits" : picks.length === 2 ? "These two fit" : "These three fit"} all of that.
            </p>
            <ul className="flex flex-wrap gap-2" aria-label="Your scent profile">
              {(answers.families ?? []).map((name) => {
                const f = families.find((x) => x.name === name);
                return (
                  <li key={name}>
                    {f ? (
                      <Link href={`/families/${f.id}`} className="flex h-[30px] items-center gap-2 border border-ink px-3 text-[12px] hover:bg-panel">
                        <Gem color={f.gem} className="h-3 w-2.5" />{name}
                      </Link>
                    ) : (
                      <span className="flex h-[30px] items-center border border-ink px-3 text-[12px]">{name}</span>
                    )}
                  </li>
                );
              })}
              {[answers.when, answers.budget].filter((x): x is string => !!x).map((x) => (
                <li key={x}><span className="flex h-[30px] items-center border border-ink px-3 text-[12px]">{x}</span></li>
              ))}
            </ul>
            <div className="mt-auto hidden gap-6 pt-6 lg:flex">
              {shopper?.resultToken && <CapsLink href={`/finder/results?r=${shopper.resultToken}`}>See your results</CapsLink>}
              <CapsLink href="/finder">Retake the quiz</CapsLink>
            </div>
          </div>
          <ul className="flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:grid lg:flex-1 lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
            {picks.map((p) => (
              <li key={p.id} className="w-[175px] shrink-0 snap-start lg:w-auto"><ProductCard product={p} /></li>
            ))}
          </ul>
          <div className="flex gap-6 px-4 lg:hidden">
            {shopper?.resultToken && <CapsLink href={`/finder/results?r=${shopper.resultToken}`}>See your results</CapsLink>}
            <CapsLink href="/finder">Retake the quiz</CapsLink>
          </div>
        </section>
      )}

      {/* 02 Shop by scent family: five photos (swipe on phone). */}
      <section className="py-12 lg:px-12 lg:py-24">
        <div className="mb-6 flex items-end justify-between gap-6 px-4 lg:mb-9 lg:px-0" data-reveal>
          <h2 className="text-h2">Shop by scent family</h2>
          <CapsLink href="/finder">Take the scent quiz</CapsLink>
        </div>
        <ul className="flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0">
          {families.map((f) => (
            <li key={f.id} className="w-[150px] shrink-0 snap-start lg:w-auto">
              <Link href={`/families/${f.id}`} className="group flex flex-col gap-2.5 lg:gap-3.5">
                <span className="relative block h-[190px] overflow-hidden bg-panel lg:h-[320px]">
                  {FAMILY_PHOTOS[f.id] && (
                    <Image
                      src={FAMILY_PHOTOS[f.id]}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 20vw, 150px"
                      placeholder="blur"
                      className="object-cover transition-transform duration-500 ease-quiet group-hover:scale-[1.03]"
                    />
                  )}
                </span>
                <span className="flex items-center gap-2 text-[12px] leading-none font-medium tracking-[0.03em] uppercase lg:text-[14px]">
                  <Gem color={f.gem} className="h-[9.6px] w-3" />
                  {f.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 03 Bestsellers this week */}
      {bestsellers.length > 0 && (
        <section className="border-t border-line px-4 py-12 lg:px-12 lg:py-24">
          <div className="mb-6 flex items-end justify-between gap-6 lg:mb-9" data-reveal>
            <h2 className="text-h2">Bestsellers this week</h2>
            <CapsLink href="/bestsellers" className="hidden lg:inline">Shop all</CapsLink>
          </div>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-5 lg:grid-cols-4 lg:gap-6">
            {bestsellers.map((p, i) => (
              <li key={p.id}><ProductCard product={p} rank={i + 1} /></li>
            ))}
          </ul>
          <Link href="/bestsellers" className={cn(outlineBtn, "mt-5 lg:hidden")}>Shop all bestsellers</Link>
          <p className="mt-9 hidden text-meta font-normal text-soft lg:block">Counted from our orders. One order counts once, whatever the size.</p>
        </section>
      )}

      {/* 04 Layering set: two photos, then the bill. */}
      {set && mist && perfume && (
        <section className="flex flex-col bg-panel lg:flex-row">
          <div className="grid shrink-0 grid-cols-2 lg:w-1/2">
            <div className="relative h-[260px] lg:h-[620px]">
              <Image src={layeringMist} alt={`${mist.product.brandName} ${mist.product.displayName}`} fill sizes="(min-width: 1024px) 25vw, 50vw" placeholder="blur" className="object-cover" />
            </div>
            <div className="relative h-[260px] lg:h-[620px]">
              <Image src={layeringNo7} alt={perfume.product.displayName} fill sizes="(min-width: 1024px) 25vw, 50vw" placeholder="blur" className="object-cover" />
            </div>
          </div>
          <div className="flex flex-1 flex-col justify-center gap-[18px] px-4 pt-7 pb-4 lg:px-20 lg:py-0">
            <p className="text-eyebrow">Wear it with</p>
            <h2 className="text-h2 lg:leading-[1.15]">{set.name}</h2>
            <p className="text-body lg:text-[15px] lg:leading-[1.55]">
              {mist.product.brandName} {mistName} softens {heroNumber && perfume.product.slug === HERO_SLUG ? `No. ${heroNumber}` : perfume.product.displayName} and makes it last into the next morning.
              {set.discountPct ? ` Buy the two together and save ${set.discountPct}%.` : null}
            </p>
            <dl className="hidden text-[13px] lg:block">
              {[mist, perfume].map((it) => (
                <div key={it.variant.id} className="flex justify-between border-b border-ink py-3.5">
                  <dt className="font-light tracking-[0.03em] uppercase">
                    {it.product.shelf === "designer" && <span className="font-semibold">{it.product.brandName} </span>}
                    {it.product.shelf === "own" ? (
                      <><span className="font-semibold">{it.product.name}</span>{it.product.number ? ` | ${it.product.number}` : null}</>
                    ) : (
                      <>{it.product.displayName}{it.product.type === "body_mist" ? " body mist" : null}</>
                    )}
                  </dt>
                  <dd className="tabular">{naira(it.variant.price)}</dd>
                </div>
              ))}
            </dl>
            <AddBundleButton slug={set.slug} block label="Add both to bag" price={set.price !== null ? naira(set.price) : undefined} disabled={set.soldOut} />
          </div>
        </section>
      )}

      {/* 05 Two shelves */}
      <section className="grid gap-9 px-4 py-12 lg:grid-cols-2 lg:gap-6 lg:px-12 lg:py-24">
        {[
          { img: shelfOwn, eyebrow: "Our own perfumes", title: "Made from one harvest at a time", body: "Each bottle is numbered and its wood is traced to a single grower.", href: "/our-perfumes", link: "Shop our perfumes" },
          {
            img: shelfDesigner,
            eyebrow: "Designer brands",
            title: "The brands you already wear",
            body: `${stocked.slice(0, 4).map((b) => b.name).join(", ")} and more. Sealed bottles from authorised distributors, each batch code recorded.`,
            href: "/designer-brands",
            link: "Shop designer brands",
          },
        ].map((s) => (
          <div key={s.href} className="flex flex-col gap-[18px]" data-reveal>
            <Link href={s.href} tabIndex={-1} aria-hidden className="relative block h-[300px] overflow-hidden lg:h-[560px]">
              <Image src={s.img} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" placeholder="blur" className="object-cover" />
            </Link>
            <p className="text-eyebrow">{s.eyebrow}</p>
            <h2 className="text-[20px] leading-tight font-light tracking-[0.02em] uppercase lg:text-[26px]">{s.title}</h2>
            <p className="text-body lg:leading-[1.55]">{s.body}</p>
            <CapsLink href={s.href} className="self-start">{s.link}</CapsLink>
          </div>
        ))}
      </section>

      {/* 06 The harvest */}
      <section className="flex flex-col bg-ink text-on-ink lg:flex-row">
        <div className="relative h-[240px] shrink-0 lg:h-[620px] lg:w-1/2">
          <Image src={harvestPhoto} alt="Agarwood smoke rising from a burner at the atelier" fill sizes="(min-width: 1024px) 50vw, 100vw" placeholder="blur" className="object-cover" />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-[18px] px-4 py-10 lg:px-20 lg:py-0">
          <p className="text-eyebrow text-peach">Where our perfumes come from</p>
          <h2 className="text-h2">One grower, one cut, one batch</h2>
          <p className="text-body leading-[1.6] text-on-ink-soft">
            We buy agarwood from single growers, rest it in our Ikoyi atelier, and bottle each harvest as its own numbered batch. When a batch sells out, it is gone.
          </p>
          {batches.length > 0 && (
            <ul className="flex pt-2">
              {batches.map((h) => (
                <li key={h.id} className="flex flex-1 flex-col gap-1 border-l border-on-ink-soft pl-3.5">
                  <span className="text-[11px] font-medium tracking-[0.03em] text-on-ink-soft uppercase">Batch {h.batch}</span>
                  <span className="text-[14px] font-light lg:text-[16px]">{[h.region, h.harvest_year].filter(Boolean).join(", ")}</span>
                </li>
              ))}
            </ul>
          )}
          <CapsLink href="/about#harvests" className="self-start text-on-ink">Read about the harvest</CapsLink>
        </div>
      </section>

      {/* 07 Discovery set: photo first on phone, right on desktop. */}
      {house && (
        <section className="flex flex-col lg:flex-row-reverse">
          <div className="relative h-[260px] shrink-0 lg:h-[620px] lg:w-1/2">
            <Image src={discoveryPhoto} alt="A sample vial of perfume oil in the sun" fill sizes="(min-width: 1024px) 50vw, 100vw" placeholder="blur" className="object-cover" />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-[18px] bg-panel px-4 py-10 lg:px-20 lg:py-0">
            <p className="text-eyebrow">Discovery set</p>
            <h2 className="text-h2">{house.vials ? `Try all ${WORDS[house.vials] ?? house.vials} before you choose` : house.name}</h2>
            <p className="text-body leading-[1.6]">
              {house.vials ? `${WORDS[house.vials]?.replace(/^./, (c) => c.toUpperCase()) ?? house.vials} of our own perfumes in ${house.vialMl ?? 2} ml vials` : house.name}
              {house.price !== null ? `, ${naira(house.price)}.` : "."} Wear each one for a day.
              {house.creditNgn ? (house.creditNgn === house.price ? " The full price comes off your first bottle." : ` ${naira(house.creditNgn)} comes off your first bottle.`) : null}
            </p>
            <div className="flex flex-col gap-3.5 lg:flex-row lg:gap-3">
              <Link href="/discovery" className={cn(priceBar, "justify-between px-5 lg:justify-start lg:gap-8 lg:px-7")}>
                {house.price !== null && <span className="tabular text-[13px] font-semibold">{naira(house.price)}</span>}
                <span className="text-btn-lg">Order the set</span>
              </Link>
              <Link href="/finder" className={outlineBtn}>Take the scent quiz</Link>
            </div>
          </div>
        </section>
      )}

      {/* 08 Brands we stock */}
      {stocked.length > 0 && (
        <section className="flex flex-col gap-5 px-4 py-12 lg:gap-7 lg:px-12 lg:py-24">
          <div className="flex items-end justify-between gap-6">
            <h2 className="text-h2">Brands we stock</h2>
            <CapsLink href="/brands" className="hidden lg:inline">All brands A to Z</CapsLink>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-3.5 border-y border-ink py-[18px] text-[13px] font-light tracking-[0.03em] uppercase lg:justify-between lg:py-7 lg:text-[18px]">
            {stocked.map((b) => (
              <li key={b.slug}><Link href={`/brands/${b.slug}`} className="link-quiet">{b.name}</Link></li>
            ))}
          </ul>
          <CapsLink href="/brands" className="self-start lg:hidden">All brands A to Z</CapsLink>
        </section>
      )}

      {/* 09 Hashtag and promises */}
      <HashtagBand samples={samples} />
    </>
  );
}
