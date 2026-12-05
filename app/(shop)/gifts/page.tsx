import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { WishlistButton } from "@/components/product/wishlist-button";
import { getBundles } from "@/lib/data/bundles";
import { getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { clock, naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import flacon from "@/public/images/gifts/amber-flacon.jpg";
import attar from "@/public/images/about/attar.jpg";
import { GiftAdd } from "./gift-add";

export const metadata: Metadata = {
  title: "Gifts",
  description: "Perfume gifts from Lagos: gift wrap and a card with your message, prices hidden in the box, same-day delivery across Lagos.",
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

/** The four picks in "Four gifts that are easy to get right" (Figma 265:1345). Missing or unpublished ones are skipped. */
const PICKS: ({ set: "discovery"; note: string } | { slug: string; ml: number; note: string })[] = [
  { set: "discovery", note: "When you do not know their taste. They keep the one they like." },
  { slug: "cambodi-rain-11", ml: 50, note: "Oud that is soft enough for someone new to it." },
  { slug: "tom-ford--oud-wood", ml: 50, note: "A name they will know, for someone who already wears oud." },
  { slug: "creed--aventus", ml: 100, note: "Fresh and woody, for someone who never wears smoky perfume." },
];

const down10k = (n: number) => Math.floor(n / 10_000) * 10_000;
const up10k = (n: number) => Math.ceil(n / 10_000) * 10_000;
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

function fullSizes(p: ProductView) {
  return p.variants.filter((v) => !v.isSample);
}

/** "Cambodi Rain | 11", "Tom Ford | Oud Wood". */
function cardName(p: ProductView) {
  return p.shelf === "own" ? `${p.name}${p.number ? ` | ${p.number}` : ""}` : `${p.brandName} | ${p.displayName.split(" | ")[0]}`;
}

function Tile({ href, title, sub, cta, photos }: { href: string; title: string; sub: [string, string]; cta: string; photos: (string | null | undefined)[] }) {
  return (
    <li>
      <Link href={href} className="group flex flex-col gap-2 lg:gap-4">
        <span className="flex overflow-hidden">
          {photos.map((src, n) => (
            <span key={n} className="relative h-[200px] flex-1 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:h-[400px]">
              {src && (
                <ProductPhoto
                  src={src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className={cn("transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none", src.startsWith("/") ? "object-cover" : "object-contain p-6 mix-blend-multiply")}
                />
              )}
            </span>
          ))}
        </span>
        <span className="text-[15px] font-light uppercase lg:text-[20px]">{title}</span>
        <span className="-mt-1 text-[13px] text-soft lg:mt-0 lg:text-[14px]">
          <span className="lg:hidden">{sub[1]}</span>
          <span className="hidden lg:inline">{sub[0]}</span>
        </span>
        <span className={cn(LINK, "hidden lg:block")}>{cta}</span>
      </Link>
    </li>
  );
}

function Switch() {
  return (
    <span aria-hidden className="relative h-[22px] w-10 shrink-0 rounded-full bg-ink">
      <span className="absolute top-[3px] left-[21px] size-4 rounded-full bg-canvas" />
    </span>
  );
}

/** Gifts (Figma 265:1285 / 266:1298): hero, gifts by budget, four picks, how a gift order works with the bag's gift options. */
export default async function GiftsPage() {
  const [products, bundles, settings] = await Promise.all([getCatalogue(), getBundles(), getSettings()]);
  const g = settings.gifting;
  const cutoff = clock(settings.delivery.same_day_cutoff);
  const wrap = naira(g.gift_wrap_ngn);
  const live = products.filter((p) => p.stock !== "sold_out" && p.fromPrice != null);

  // Gifts by budget: each tile is worked out from what is on the shelf.
  const house = bundles.find((b) => b.kind === "discovery_fixed" && b.price != null);
  const mists = live.filter((p) => p.type === "body_mist");
  const cheapMist = mists.length ? Math.min(...mists.map((p) => p.fromPrice ?? 0)) : 0;
  const lowTop = up10k(Math.max(cheapMist, house?.price ?? 0));
  const own = live.filter((p) => p.shelf === "own" && p.type === "perfume");
  const ownSize = own.length ? fullSizes(own[0])[0]?.sizeMl ?? null : null;
  const ownPrices = own.map((p) => p.fromPrice ?? 0);
  const topBand = [...(settings.price_bands ?? [])].reverse().find((b) => b.min != null && b.max == null);
  const designerTop = topBand ? live.filter((p) => p.shelf === "designer" && p.type === "perfume" && (p.fromPrice ?? 0) >= topBand.min! && p.image) : [];
  const designerPhoto = designerTop.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0))[0];
  const sets = bundles.filter((b) => b.kind === "layering" && !b.soldOut && b.price != null);
  const setFrom = sets.length ? Math.min(...sets.map((s) => s.price!)) : null;
  const firstSet = sets[0];

  const tiles = [
    mists.length && lowTop
      ? { href: `/under/${lowTop / 1000}k`, title: `Under ${naira(lowTop)}`, sub: [house ? "Body mists and the discovery set" : "Body mists", house ? "Mists, discovery set" : "Body mists"] as [string, string], cta: `Shop under ${naira(lowTop)}`, photos: [(mists.find((p) => p.fromPrice === cheapMist && p.image) ?? mists[0]).image?.url] }
      : null,
    own.length
      ? { href: "/our-perfumes", title: `${naira(down10k(Math.min(...ownPrices)))} to ${naira(up10k(Math.max(...ownPrices)))}`, sub: [`Our own perfumes${ownSize ? `, ${sizeLabel(ownSize)}` : ""}`, "Our own perfumes"] as [string, string], cta: "Shop our perfumes", photos: [(own.find((p) => p.number === "03") ?? own[0]).image?.url] }
      : null,
    topBand && designerPhoto
      ? { href: `/designer-brands?price=${topBand.id}`, title: topBand.label, sub: ["Designer perfumes", "Designer perfumes"] as [string, string], cta: "Shop designer", photos: [designerPhoto.image?.url] }
      : null,
    firstSet && setFrom
      ? { href: "/layering", title: "Layering sets", sub: [`A mist and a perfume, from ${naira(setFrom)}`, `From ${naira(setFrom)}`] as [string, string], cta: "Shop the sets", photos: [firstSet.items.find((i) => i.role === "mist")?.product.image?.url, firstSet.items.find((i) => i.role === "perfume")?.product.image?.url] }
      : null,
  ].filter((t): t is NonNullable<typeof t> => !!t);

  // Four picks.
  const picks = PICKS.map((pick) => {
    if ("set" in pick) {
      if (!house) return null;
      return { key: house.slug, name: "Discovery set", note: pick.note, photo: attar.src, product: null, bundleSlug: house.slug, variantId: undefined, soldOut: house.soldOut, detail: `${WORDS[house.vials ?? 0] ?? house.vials} ${house.vialMl ?? 2} ml vials · ${naira(house.price)}` };
    }
    const p = products.find((x) => x.slug === pick.slug);
    if (!p) return null;
    const sizes = fullSizes(p);
    const v = sizes.find((x) => x.sizeMl === pick.ml) ?? sizes[0];
    if (!v) return null;
    return { key: p.slug, name: cardName(p), note: pick.note, photo: p.image?.url ?? null, product: p, bundleSlug: undefined, variantId: v.id, soldOut: v.stock === "sold_out", detail: `${p.shelf === "own" ? "Our own" : "Designer"} · ${sizeLabel(v.sizeMl)} · ${naira(v.price)}` };
  }).filter((x): x is NonNullable<typeof x> => !!x);

  const example = "Happy birthday, Ada. Smoky, like you asked for. Love, T.";

  return (
    <>
      {/* 01 Hero (265:1303 / 266:1309) */}
      <section className="flex flex-col lg:flex-row">
        <div className="relative h-[300px] lg:order-last lg:aspect-square lg:h-auto lg:w-1/2">
          <Image src={flacon} alt="An amber perfume bottle on a peach backdrop" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" placeholder="blur" />
        </div>
        <div className="flex flex-col justify-center gap-4 bg-peach px-4 pt-7 pb-9 lg:w-1/2 lg:gap-6 lg:py-16 lg:pr-20 lg:pl-12">
          <p className={EYEBROW}>Gifts</p>
          <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[56px]">Perfume gifts, wrapped with your message</h1>
          <p className="text-[15px] leading-[1.55] lg:text-[17px]">
            Gift wrap is {wrap} and your note goes inside on a card. Order by {cutoff} and it reaches them in Lagos the same evening, or send it anywhere in Nigeria or abroad.
          </p>
          <div className="flex flex-col gap-5 pt-1 lg:flex-row lg:items-center lg:gap-7 lg:pt-2">
            <Link href="/finder" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">
              Find a gift in {WORDS[settings.finder?.questions?.length ?? 5]?.toLowerCase() ?? "five"} questions
            </Link>
            <a href="#budget" className={cn(LINK, "self-start lg:self-auto")}>Shop gifts by budget</a>
          </div>
        </div>
      </section>

      {/* 02 Gifts by budget (265:1313 / 266:1317) */}
      {tiles.length > 0 && (
        <section id="budget" aria-labelledby="budget-title" className="flex scroll-mt-24 flex-col gap-4 px-4 py-11 lg:gap-10 lg:px-12 lg:py-24">
          <h2 id="budget-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">Gifts by budget</h2>
          <ul className="grid grid-cols-2 gap-x-2.5 gap-y-5 lg:grid-cols-4 lg:gap-6">
            {tiles.map((t) => <Tile key={t.href} {...t} />)}
          </ul>
        </section>
      )}

      {/* 03 Gift picks (265:1341 / 266:1341) */}
      {picks.length > 0 && (
        <section aria-labelledby="picks-title" className="flex flex-col gap-4 bg-panel px-4 py-11 lg:gap-10 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="picks-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">{WORDS[picks.length]} gifts that are easy to get right</h2>
            <p className="hidden text-[15px] text-soft lg:block">Each one can be wrapped at checkout.</p>
          </div>
          <ul className="grid gap-4 lg:grid-cols-4 lg:gap-6">
            {picks.map((c) => {
              const href = c.product ? `/p/${c.product.slug}` : "/discovery";
              return (
                <li key={c.key} className="flex flex-col">
                  <div className="group relative aspect-[358/318] overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:aspect-square">
                    <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
                      {c.photo && (
                        <ProductPhoto
                          src={c.photo}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 25vw, 100vw"
                          className={cn("transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none", c.photo.startsWith("/") ? "object-cover" : "object-contain p-8 mix-blend-multiply")}
                        />
                      )}
                    </Link>
                    {c.product && <WishlistButton productId={c.product.id} name={c.name} className="absolute top-3 right-3" />}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 py-3.5">
                    <h3 className="text-[15px] font-medium"><Link href={href} className="hover:underline">{c.name}</Link></h3>
                    <p className="text-[14px]">{c.note}</p>
                  </div>
                  <GiftAdd variantId={c.variantId} bundleSlug={c.bundleSlug} name={c.name} detail={c.detail} soldOut={c.soldOut} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 04 How a gift order works (265:1382 / 266:1371) */}
      <section aria-labelledby="how-title" className="flex flex-col lg:flex-row">
        <div className="flex flex-1 flex-col gap-5 bg-ink px-4 py-10 text-on-ink lg:gap-8 lg:py-24 lg:pr-20 lg:pl-12">
          <p className={cn(EYEBROW, "text-[#e2b38a]")}>How a gift order works</p>
          <h2 id="how-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[44px]">Wrapped, written, sent to them</h2>
          <ol className="flex flex-col gap-5 lg:gap-8">
            {[
              [`Wrap and a card, ${wrap}`, "Tick gift wrap in your bag and write your message. It is printed on a card that goes inside the box."],
              g.hide_prices_option ? ["No prices inside", "The slip in the box shows what is in it, never what you paid."] : null,
              ["Sent to their door", "Add their name, phone and address at checkout. The rider calls them, not you, and we let you know when it is delivered."],
            ]
              .filter((s): s is string[] => !!s)
              .map(([t, d], n) => (
                <li key={t} className="flex gap-4 border-t border-white/20 pt-4 lg:gap-6 lg:pt-5">
                  <span className="text-[26px] leading-none font-light text-[#e2b38a] lg:text-[32px]">0{n + 1}</span>
                  <span className="flex flex-col gap-1.5 lg:gap-2">
                    <span className="text-[15px] font-medium tracking-[0.02em] uppercase lg:text-[16px]">{t}</span>
                    <span className="text-[14px] leading-[1.55] text-[#d8d2c8] lg:text-[15px]">{d}</span>
                  </span>
                </li>
              ))}
          </ol>
        </div>

        {/* What the bag's gift options look like (desktop only in the design). */}
        <figure className="hidden flex-col justify-center gap-5 bg-panel py-24 pr-12 pl-20 lg:flex lg:w-1/2">
          <figcaption className={EYEBROW}>In your bag</figcaption>
          <div className="flex flex-col gap-4 border border-line bg-canvas p-6">
            {[
              ["Gift wrap and card", wrap],
              ["Send it to someone else", "Add their address at checkout"],
              g.hide_prices_option ? ["Hide prices in the box", null] : null,
            ]
              .filter((o): o is [string, string | null] => !!o)
              .map(([t, s]) => (
                <div key={t} className="flex items-center gap-4 border-b border-line pb-3.5">
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[15px] font-medium">{t}</span>
                    {s && <span className="text-[13px] text-soft">{s}</span>}
                  </span>
                  <Switch />
                </div>
              ))}
            <p className={EYEBROW}>Your message</p>
            <p className="h-[110px] border border-ink px-4 py-3.5 text-[15px] leading-[1.5]">{example}</p>
            <p className="flex justify-between text-[12px] text-soft">
              <span>Printed on the card, as you type it</span>
              <span className="tabular">{example.length} / {g.message_max_chars}</span>
            </p>
          </div>
        </figure>
      </section>
    </>
  );
}
