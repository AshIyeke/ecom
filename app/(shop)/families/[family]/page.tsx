import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { Gem } from "@/components/ui/gem";
import { getBundles } from "@/lib/data/bundles";
import { getCatalogue, getFamilies, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { FAMILY_CONTENT } from "@/lib/family-content";
import { FAMILY_PHOTOS } from "@/lib/family-photos";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import attar from "@/public/images/about/attar.jpg";

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const H2 = "text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]";
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number) => WORDS[n] ?? String(n);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

async function findFamily(id: string) {
  return (await getFamilies()).find((f) => f.id === id) ?? null;
}

export async function generateStaticParams() {
  return (await getFamilies()).map((f) => ({ family: f.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ family: string }> }): Promise<Metadata> {
  const f = await findFamily((await params).family);
  if (!f) return {};
  const c = FAMILY_CONTENT[f.id];
  return {
    title: `${c?.plain ?? f.name} perfumes`,
    description: f.story?.slice(0, 155) ?? (c ? `${c.lede} ${c.feel}` : `${f.name} perfumes at Oud & Origin.`),
    alternates: { canonical: `/families/${f.id}` },
  };
}

/** "Cambodi Rain" + "11", "Tom Ford" + "Oud Wood". */
function nameParts(p: ProductView) {
  if (p.shelf === "own") return { lead: p.name, rest: p.number };
  return { lead: p.brandName, rest: p.displayName.split(" | ")[0] };
}

/** Scent family page (Figma Oud & Smoky 272:1441 / 273:1454): switcher, hero, notes, shelf, new-to ladder, close families. */
export default async function FamilyPage({ params, searchParams }: { params: Promise<{ family: string }>; searchParams: SearchParams }) {
  const f = await findFamily((await params).family);
  if (!f) notFound();
  const [families, catalogue, sets, settings] = await Promise.all([getFamilies(), getCatalogue(), getBundles("discovery_fixed"), getSettings()]);
  const c = FAMILY_CONTENT[f.id];
  const plain = c?.plain ?? f.name;

  const inFamily = catalogue.filter((p) => p.family?.id === f.id);
  const own = inFamily.filter((p) => p.shelf === "own");
  const designer = inFamily.filter((p) => p.shelf !== "own");
  const parts: string[] = [];
  if (own.length) parts.push(`${word(own.length)} of our own perfumes`);
  if (designer.length === 1) parts.push(`${designer[0].brandName} ${nameParts(designer[0]).rest}`);
  else if (designer.length) parts.push(`${word(designer.length)} from designer brands`);
  const shelfLine = inFamily.length ? `${cap(word(inFamily.length))} on our shelf: ${parts.join(" and ")}.` : "";

  // Ladder: three in-stock perfumes, our own first, then designer bestsellers, set out from lightest to strongest.
  const score = (p: ProductView) => (p.shelf === "own" ? 10_000 : 0) + (p.isBestseller ? 1000 - (p.bestsellerRank ?? 99) : 0) + (p.ratingCount ?? 0);
  const pool = inFamily.filter((p) => p.type === "perfume" && p.stock !== "sold_out" && p.intensity != null).sort((a, b) => score(b) - score(a));
  const ladder = pool.length >= 3 ? pool.slice(0, 3).sort((a, b) => a.intensity! - b.intensity! || score(b) - score(a)) : [];

  const house = sets[0];
  const vialMl = house?.vialMl ?? settings.samples?.size_ml ?? 2;
  const closeFamilies = (c?.close ?? []).map((id) => families.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x);
  const allPhotos = c?.notes.every((n) => n.photo);

  const switcher = (
    <nav aria-label="Scent families" className="border-b border-line">
      <ul className="flex items-center gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] lg:gap-7 lg:px-12 lg:py-3.5">
        <li className="hidden shrink-0 text-[12px] text-soft lg:block">Scent families</li>
        {families.map((x) => (
          <li key={x.id} className="shrink-0">
            <Link
              href={`/families/${x.id}`}
              aria-current={x.id === f.id ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 text-[12px] font-medium tracking-[0.03em] uppercase",
                "h-9 border px-3 lg:h-auto lg:border-0 lg:border-b-2 lg:px-0 lg:pb-1",
                x.id === f.id ? "border-ink text-ink" : "border-line text-soft hover:text-ink lg:border-transparent",
              )}
            >
              <Gem color={x.gem} className="h-[8.5px] w-[8.5px]" />
              {x.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  const hero = (
    <>
      {switcher}
      {/* 01 Hero (272:1476 / 273:1481 + 273:1482) */}
      <section className="flex flex-col lg:h-[680px] lg:flex-row">
        <div className="relative h-[260px] lg:h-auto lg:w-1/2 lg:shrink-0">
          {FAMILY_PHOTOS[f.id] && <Image src={FAMILY_PHOTOS[f.id]} alt="" fill priority placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-4 bg-peach px-4 pt-7 pb-8 lg:gap-6 lg:pr-12 lg:pl-20">
          <p className={cn(EYEBROW, "flex items-center gap-2.5")}><Gem color={f.gem} className="size-[9px] lg:size-[11px]" />Scent family</p>
          <h1 className="text-[30px] leading-[1.05] font-light uppercase lg:text-[64px]">{plain} perfumes</h1>
          <p className="text-[15px] leading-[1.55] lg:text-[17px]">{c?.lede} {shelfLine}</p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-7 lg:pt-2">
            <a href="#shelf" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">
              {inFamily.length > 1 && inFamily.length <= 12 ? `Shop the ${word(inFamily.length)}` : `Shop ${plain.toLowerCase()}`}
            </a>
            <Link href="/finder" className={LINK}>Not sure? Take the Finder</Link>
          </div>
        </div>
      </section>

      {/* 02 What it smells like (272:1488 / 273:1491) */}
      {c && (
        <section aria-labelledby="smells-title" className="flex flex-col gap-3.5 px-4 pt-10 lg:gap-10 lg:px-12 lg:pt-24">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:gap-20">
            <h2 id="smells-title" className={cn(H2, "lg:shrink-0")}>What {plain.toLowerCase()} smells like</h2>
            <p className="text-[13px] text-soft lg:flex-1 lg:text-[15px]"><span className="lg:hidden">{c.feelShort}</span><span className="hidden lg:inline">{c.feel}</span></p>
          </div>
          <ul className={cn("flex flex-col lg:grid lg:grid-cols-3 lg:gap-6", allPhotos ? "gap-3.5" : "gap-0")}>
            {c.notes.map((n) =>
              allPhotos ? (
                <li key={n.name} className="flex items-center gap-3.5 lg:flex-col lg:items-stretch">
                  <span className="relative size-24 shrink-0 overflow-hidden lg:h-[360px] lg:w-full">
                    <Image src={n.photo!} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 432px, 96px" className="object-cover" />
                  </span>
                  <span className="flex flex-col gap-1 lg:gap-3.5">
                    <span className="text-[16px] font-light uppercase lg:text-[20px]">{n.name}</span>
                    <span className="text-[13px] leading-[1.5] text-soft lg:text-[14px]"><span className="lg:hidden">{n.short}</span><span className="hidden lg:inline">{n.line}</span></span>
                  </span>
                </li>
              ) : (
                <li key={n.name} className="flex flex-col gap-1 border-t border-line py-3.5 lg:gap-3 lg:border-ink lg:pt-[18px]">
                  <span className="text-[16px] font-light uppercase lg:text-[20px]">{n.name}</span>
                  <span className="text-[13px] leading-[1.5] text-soft lg:text-[14px]">{n.line}</span>
                </li>
              ),
            )}
          </ul>
        </section>
      )}
    </>
  );

  const tail = (
    <>
      {/* 04 New to the family (272:1554 / 273:1552) */}
      {c && (ladder.length === 3 || house) && (
        <section aria-labelledby="new-title" className="mt-12 flex flex-col lg:mt-24 lg:h-[640px] lg:flex-row">
          <div className="flex flex-1 flex-col justify-center gap-3.5 bg-ink px-4 py-10 text-on-ink lg:gap-[22px] lg:py-24 lg:pr-20 lg:pl-12">
            <p className={cn(EYEBROW, "text-[#e2b38a]")}>{c.newTo}</p>
            <h2 id="new-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[44px]">{c.ladder.title}</h2>
            {ladder.length === 3 && (
              <ol>
                {ladder.map((p, i) => {
                  const n = nameParts(p);
                  return (
                    <li key={p.id} className="border-t border-white/22 py-3 lg:py-3.5">
                      <Link href={`/p/${p.slug}`} className="flex items-baseline justify-between gap-4 uppercase hover:underline">
                        <span className="shrink-0 text-[12px] font-medium tracking-[0.04em] text-[#e2b38a] lg:text-[13px]">{c.ladder.steps[i]}</span>
                        <span className="text-right text-[14px] font-light tracking-[0.02em] lg:text-[15px]"><b className="font-bold">{n.lead}</b>{n.rest && <> | {n.rest}</>}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
            {house && (
              <>
                <p className="hidden text-[15px] leading-[1.55] text-[#d8d2c8] lg:block">
                  Or try all of ours in {vialMl} ml vials first: the discovery set is {naira(house.price)} and comes off your first bottle.
                </p>
                <Link href="/discovery" className="flex h-[52px] items-center justify-center bg-canvas px-7 text-btn-lg text-ink hover:bg-panel lg:self-start">
                  See the discovery set<span className="lg:hidden">&nbsp;· {naira(house.price)}</span>
                </Link>
              </>
            )}
          </div>
          <div className="relative hidden lg:block lg:w-1/2 lg:shrink-0">
            <Image src={attar} alt="" fill placeholder="blur" sizes="50vw" className="object-cover" />
          </div>
        </section>
      )}

      {/* 05 Close families (272:1571 / 273:1566) */}
      {closeFamilies.length > 0 && (
        <section aria-labelledby="close-title" className="px-4 py-10 lg:px-12 lg:py-24">
          <h2 id="close-title" className={H2}>{c?.closeTitle}</h2>
          <ul className="mt-3 flex flex-col gap-3 lg:mt-8 lg:grid lg:grid-cols-2 lg:gap-6">
            {closeFamilies.map((x) => {
              const picks = catalogue.filter((p) => p.family?.id === x.id && p.type === "perfume" && p.stock !== "sold_out").sort((a, b) => score(b) - score(a)).slice(0, 3);
              return (
                <li key={x.id}>
                  <Link href={`/families/${x.id}`} className="group flex items-center gap-3.5 border border-line pr-4 hover:border-ink lg:items-stretch lg:gap-0 lg:pr-0">
                    <span className="relative size-20 shrink-0 overflow-hidden lg:size-[300px]">
                      {FAMILY_PHOTOS[x.id] && <Image src={FAMILY_PHOTOS[x.id]} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 300px, 80px" className="object-cover" />}
                    </span>
                    <span className="flex flex-1 items-center gap-3 lg:flex-col lg:items-start lg:justify-center lg:p-7">
                      <span className="flex items-center gap-2.5 text-[14px] font-bold uppercase lg:text-[22px] lg:font-light">
                        <Gem color={x.gem} className="size-[7px] lg:size-[9px]" />
                        {x.name}
                      </span>
                      <span className="hidden text-[14px] leading-[1.55] text-soft lg:block">
                        {FAMILY_CONTENT[x.id]?.teaser} {picks.map((p) => (p.shelf === "own" ? p.name : nameParts(p).rest)).join(", ")}{picks.length ? "." : ""}
                      </span>
                      <span className={cn(LINK, "hidden lg:inline")}>See {x.name}</span>
                    </span>
                    <span aria-hidden className="text-[16px] lg:hidden">→</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );

  return (
    <ShelfPage
      title={f.name}
      hero={hero}
      heading={`${f.name} on our shelf`}
      tail={tail}
      scope={{ family: [f.id] }}
      hide={["family"]}
      searchParams={await searchParams}
      basePath={`/families/${f.id}`}
    />
  );
}
