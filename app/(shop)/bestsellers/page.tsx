import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product/product-card";
import { ProductPhoto } from "@/components/product/product-photo";
import { Gem } from "@/components/ui/gem";
import { getBundles } from "@/lib/data/bundles";
import { getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { clock, naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RankAdd } from "./rank-add";

export const metadata: Metadata = {
  title: "Bestsellers",
  description: "The perfumes Lagos buys most from Oud & Origin: our own perfumes, designer brands and body mists on one list.",
  alternates: { canonical: "/bestsellers" },
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const TYPE_LABEL: Record<string, string> = { body_mist: "Body mist", hair_mist: "Hair mist" };
const pad = (n: number) => String(n).padStart(2, "0");
const local = (url: string) => url.startsWith("/");

function nameParts(p: ProductView) {
  if (p.shelf === "own") return { lead: p.name, rest: p.number ? ` | ${p.number}` : "" };
  const [base, number] = p.displayName.split(" | ");
  return number ? { lead: `${p.brandName} ${base}`, rest: ` | ${number}` } : { lead: p.brandName, rest: ` ${base}` };
}

function Thumb({ p, className, sizes }: { p: ProductView | undefined; className: string; sizes: string }) {
  const img = p?.image;
  return (
    <span className={cn("relative block shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)]", className)}>
      {img && <ProductPhoto src={img.url} alt="" fill sizes={sizes} className={local(img.url) ? "object-cover" : "object-contain p-2 mix-blend-multiply"} />}
    </span>
  );
}

/** Bestsellers (Figma 275:1487 / 276:1500): intro, list tabs, top three, places 04 to 08 (and the rest), other lists. */
export default async function Bestsellers() {
  const [catalogue, settings, discovery] = await Promise.all([getCatalogue(), getSettings(), getBundles("discovery_fixed")]);
  const list = catalogue.filter((p) => p.isBestseller).sort((a, b) => (a.bestsellerRank ?? 999) - (b.bestsellerRank ?? 999));
  const top = list.slice(0, 3);
  const rows = list.slice(3, 8);
  const more = list.slice(8);
  const house = discovery[0];

  const newIn = catalogue.filter((p) => p.isNew);
  const under = (n: number) => catalogue.filter((p) => p.fromPrice != null && p.fromPrice <= n);
  const under50 = under(50_000);
  const under200 = under(200_000);
  const lists = [
    { href: "/new", label: "New in", count: newIn.length, unit: "perfumes", pick: newIn.find((p) => p.shelf === "own" && p.image) ?? newIn.find((p) => p.image), text: "New harvest batches of our own perfumes and the latest designer arrivals." },
    { href: "/under/50k", label: `Under ${naira(50_000)}`, count: under50.length, unit: "picks", pick: under50.find((p) => p.type === "body_mist" && p.image) ?? under50.find((p) => p.image), text: `Body mists, travel sizes${house ? ` and our discovery set of ${house.vials ?? 6} vials` : ""}.` },
    { href: "/under/200k", label: `Under ${naira(200_000)}`, count: under200.length, unit: "picks", pick: under200.find((p) => p.shelf === "own" && p.image && p.id !== newIn[0]?.id) ?? under200.find((p) => p.image), text: "Our own perfumes at 50 ml, plus the mists and the discovery set." },
  ].filter((l) => l.count > 0);
  const tabs = [{ href: "/bestsellers", label: "Bestsellers", count: list.length, current: true }, ...lists.map((l) => ({ ...l, current: false }))];
  const cutoff = clock(settings.delivery.same_day_cutoff);

  return (
    <>
      {/* 01 Intro (275:1505 / 276:1511) */}
      <section className="flex flex-col gap-3.5 bg-peach px-5 pt-10 pb-6 lg:gap-6 lg:px-16 lg:pt-24 lg:pb-16">
        <p className={cn(EYEBROW, "text-caramel")}>Shop by list</p>
        <h1 className="text-[48px] leading-[1.05] font-light uppercase lg:text-[96px]">Bestsellers</h1>
        <p className="max-w-[620px] text-[16px] leading-[1.5] text-soft lg:text-[18px]">
          What Lagos buys most from us: our own perfumes, designer brands and body mists on one list.
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-[13px] lg:pt-2"><span className="font-medium">Counted from our orders</span><span className="hidden text-soft lg:inline">One order counts once, whatever the size</span></p>
      </section>

      {/* List tabs (275:1514) / chips (276:1516) */}
      <nav aria-label="Lists" className="border-b border-line">
        <div className="flex items-end gap-2 overflow-x-auto px-5 py-4 [scrollbar-width:none] lg:gap-10 lg:px-16 lg:py-0 lg:pt-6">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.current ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2 text-[12px] tracking-[0.03em] uppercase lg:text-[13px]",
                "h-9 border px-3.5 lg:h-auto lg:border-0 lg:px-0 lg:pb-[18px]",
                t.current ? "border-ink font-semibold lg:border-b-2" : "border-line font-medium text-soft hover:text-ink",
              )}
            >
              {t.label}<span className="text-[12px] font-normal tracking-normal text-soft normal-case">{t.count}</span>
            </Link>
          ))}
          <p className="ml-auto hidden shrink-0 pb-[18px] text-[12px] text-soft lg:block">Same-day in Lagos if you order by {cutoff}</p>
        </div>
      </nav>

      {/* 02 Top three (275:1530 / 276:1529) */}
      {top.length > 0 && (
        <section aria-labelledby="top-title" className="px-5 pt-9 pb-10 lg:px-16 lg:pt-20 lg:pb-24">
          <div className="flex items-end justify-between gap-6">
            <div className="flex flex-col gap-3.5">
              <p id="top-title" className={cn(EYEBROW, "text-caramel")}><span className="lg:hidden">This week’s top three</span><span className="hidden lg:inline">This week</span></p>
              <h2 className="hidden text-[44px] leading-[1.05] font-light uppercase lg:block">The top three</h2>
            </div>
            <Link href="/shop" className={cn(LINK, "hidden shrink-0 lg:inline")}>Shop all perfumes</Link>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 lg:mt-10 lg:grid-cols-3 lg:gap-6">
            {top.map((p, i) => (
              <li key={p.id} className={cn(i === 0 && "col-span-2 lg:col-span-1")}>
                <ProductCard product={p} rank={i + 1} priority />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 03 Places 04 to 08 (275:1585 / 276:1565) */}
      {rows.length > 0 && (
        <section aria-labelledby="rest-title" className="flex flex-col bg-panel px-5 pt-9 pb-9 lg:flex-row lg:gap-20 lg:px-16 lg:py-[88px]">
          <div className="flex flex-col gap-3 lg:w-[340px] lg:shrink-0 lg:gap-5">
            <p className={cn(EYEBROW, "text-caramel")}>Rest of the list</p>
            <h2 id="rest-title" className="text-[30px] leading-[1.05] font-light uppercase lg:text-[44px]">Places {pad(4)} to {pad(3 + rows.length)}</h2>
            <p className="hidden text-[15px] leading-[1.55] text-soft lg:block">One order counts once, whatever the size, so a single big order can’t push a perfume up the list.</p>
          </div>
          <div className="min-w-0 flex-1">
            <ol>{rows.map((p, i) => <Row key={p.id} p={p} place={i + 4} />)}</ol>
            {more.length > 0 && (
              <details className="group">
                <summary className={cn(LINK, "inline-block cursor-pointer list-none pt-5 lg:pt-7 group-open:hidden [&::-webkit-details-marker]:hidden")}>
                  See places {pad(9)} {more.length === 2 ? "and" : "to"} {pad(8 + more.length)}
                </summary>
                <ol>{more.map((p, i) => <Row key={p.id} p={p} place={i + 9} />)}</ol>
              </details>
            )}
            <Link href="/finder" className={cn(LINK, "mt-4 inline-block lg:mt-7")}>Get a perfume picked for you</Link>
          </div>
        </section>
      )}

      {/* 04 Other lists (275:1654 / 276:1627) */}
      <section aria-labelledby="lists-title" className="bg-ink px-5 py-10 text-on-ink lg:px-16 lg:pt-24 lg:pb-[104px]">
        <p className={cn(EYEBROW, "text-[#e2b38a]")}>Other lists</p>
        <h2 id="lists-title" className="mt-3.5 text-[26px] leading-[1.05] font-light uppercase lg:text-[48px]">Shop by what’s new or what it costs</h2>
        <ul className={cn("mt-5 flex flex-col gap-5 lg:mt-11 lg:grid lg:gap-6", lists.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
          {lists.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group flex items-center gap-4 lg:flex-col lg:items-stretch">
                <Thumb p={l.pick} className="size-24 lg:h-[320px] lg:w-full" sizes="(min-width: 1024px) 33vw, 96px" />
                <span className="flex flex-1 flex-col gap-1.5 lg:flex-row lg:items-center lg:pt-2">
                  <span className="text-[20px] font-light tracking-[0.04em] uppercase group-hover:underline lg:text-[24px]">{l.label}</span>
                  <span className="text-[12px] font-medium tracking-[0.04em] text-[#e2b38a] uppercase lg:ml-auto">{l.count} {l.unit}</span>
                </span>
                <span aria-hidden className="text-[18px] lg:hidden">→</span>
                <span className="hidden text-[15px] leading-[1.55] text-[#d8d2c8] lg:block">{l.text}</span>
                <span className={cn(LINK, "hidden lg:inline")}>Shop {l.label.charAt(0).toLowerCase() + l.label.slice(1)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Row({ p, place }: { p: ProductView; place: number }) {
  const full = p.variants.filter((v) => !v.isSample);
  const buy = full.find((v) => v.stock !== "sold_out") ?? null;
  const shown = buy ?? full[0];
  const n = nameParts(p);
  const kind = p.type === "perfume" ? (p.concentration ?? "Perfume") : (TYPE_LABEL[p.type] ?? "");
  const kindLabel = kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : "";
  return (
    <li className="flex items-center gap-3.5 border-b border-line py-4 lg:gap-7 lg:py-5">
      <span className="w-8 shrink-0 text-[26px] font-light text-caramel lg:w-14 lg:text-[36px]">{pad(place)}</span>
      <Link href={`/p/${p.slug}`} tabIndex={-1} aria-hidden className="shrink-0">
        <Thumb p={p} className="size-[72px] lg:size-[88px]" sizes="88px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:gap-2">
        {p.family && <p className="flex items-center gap-2 text-[10px] font-medium tracking-[0.04em] text-soft uppercase lg:text-[11px]"><Gem color={p.family.gem} className="size-[6px] lg:size-[7px]" />{p.family.name}</p>}
        <Link href={`/p/${p.slug}`} className="text-[14px] font-light tracking-[0.02em] uppercase hover:underline lg:text-[16px]"><b className="font-bold">{n.lead}</b>{n.rest}</Link>
        <p className="hidden text-[13px] text-soft lg:block">{[kindLabel, sizeLabel(shown?.sizeMl)].filter(Boolean).join("  ·  ")}</p>
        <p className="tabular text-[14px] font-medium lg:hidden">{naira(shown?.price ?? p.fromPrice)}</p>
      </div>
      <p className="tabular hidden shrink-0 text-[16px] font-medium lg:block">{naira(shown?.price ?? p.fromPrice)}</p>
      <RankAdd variantId={buy?.id ?? null} name={`${n.lead}${n.rest}`} />
    </li>
  );
}
