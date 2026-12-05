import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue, getFamilies, type ProductView } from "@/lib/data/catalogue";
import { ProductPhoto } from "@/components/product/product-photo";
import { QuickAdd } from "@/components/product/quick-add";
import { FinderAdd } from "@/components/finder/finder-buy";
import { saveFinderResult } from "@/lib/actions/finder";
import { differenceLine, profileHeadline, type FinderAnswers } from "@/lib/domain/finder";
import { naira, sizeLabel } from "@/lib/format";
import attar from "@/public/images/about/attar.jpg";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your scent quiz result", robots: { index: false } };

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
const CHIP = "flex items-center gap-2.5 border border-ink px-4 py-2.5 text-[12px] font-medium tracking-[0.03em] uppercase";

/** "Smoked Agarwood | 07" (bold name, light number) or "Tom Ford Oud Wood" (bold brand). */
function Name({ p }: { p: ProductView }) {
  return p.shelf === "own" ? (
    <><b className="font-bold">{p.name}</b>{p.number && <> | {p.number}</>}</>
  ) : (
    <><b className="font-bold">{p.brandName}</b> {p.displayName}</>
  );
}

function Photo({ p, sizes, priority }: { p: ProductView; sizes: string; priority?: boolean }) {
  if (!p.image) return null;
  const own = p.image.url.startsWith("/");
  return (
    <ProductPhoto
      src={p.image.url}
      alt={p.image.alt ?? (p.shelf === "own" ? p.name : `${p.brandName} ${p.displayName}`)}
      fill
      priority={priority}
      sizes={sizes}
      className={own ? "object-cover" : "object-contain p-12 mix-blend-multiply"}
    />
  );
}

/** The size the buttons add: the cheapest full-size bottle in stock. */
function mainSize(p: ProductView) {
  return p.variants.filter((v) => !v.isSample && v.stock !== "sold_out").sort((a, b) => a.price - b.price)[0] ?? null;
}

/** Finder results (Figma 254:1102 / 255:1209): scent profile, top match, two to compare, the sample set. */
export default async function FinderResultsPage({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  if (!r || !/^[a-f0-9]{18}$/.test(r)) notFound();
  const { data: res } = await supabaseAdmin
    .from("finder_results")
    .select("answers, top_product_id, alternate_ids, reasons, user_id, saved")
    .eq("share_token", r)
    .maybeSingle();
  if (!res) notFound();
  const supabase = await createClient();
  const [{ data: auth }, products, families] = await Promise.all([supabase.auth.getUser(), getCatalogue(), getFamilies()]);
  const top = products.find((p) => p.id === res.top_product_id);
  if (!top) notFound();
  const alternates = res.alternate_ids.map((id) => products.find((p) => p.id === id)).filter((p): p is ProductView => !!p);
  const answers = res.answers as FinderAnswers;
  const gift = answers.who === "A gift";
  const saved = !!auth.user && res.saved && res.user_id === auth.user.id;
  const size = mainSize(top);

  const chips = [
    ...(answers.families ?? []).map((name) => {
      const f = families.find((x) => x.name === name);
      return { label: name, gem: f?.gem, href: f ? `/families/${f.id}` : undefined };
    }),
    ...[answers.when, answers.strength, answers.budget].filter((x): x is string => !!x).map((label) => ({ label, gem: undefined, href: undefined })),
  ];
  const three = [top, ...alternates];
  const samples = three
    .map((p) => ({ p, v: p.variants.find((v) => v.isSample && v.stock !== "sold_out") }))
    .filter((x): x is { p: ProductView; v: NonNullable<typeof x.v> } => !!x.v);
  const sampleTotal = samples.reduce((n, s) => n + s.v.price, 0);

  return (
    <>
      {/* 01 Your scent profile (254:1120) */}
      <section className="flex flex-col gap-8 bg-peach px-4 pt-10 pb-10 lg:flex-row lg:items-end lg:gap-20 lg:px-12 lg:py-18">
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          <p className={EYEBROW}>Your scent profile · {gift ? "As a gift" : "For me"}</p>
          <h1 className="text-[34px] leading-[1.05] font-light uppercase lg:text-[64px]">{profileHeadline(answers)}</h1>
          {chips.length > 0 && (
            <ul className="flex flex-wrap gap-2 pt-2" aria-label="From your answers">
              {chips.map((c) => {
                const inner = (
                  <>
                    {c.gem && <span aria-hidden className="size-2 rotate-45" style={{ background: c.gem }} />}
                    {c.label}
                  </>
                );
                return (
                  <li key={c.label}>
                    {c.href ? <Link href={c.href} className={cn(CHIP, "hover:bg-canvas")}>{inner}</Link> : <span className={CHIP}>{inner}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex items-center gap-6 lg:flex-col lg:items-end lg:gap-4">
          {saved ? (
            <p className="flex h-[52px] items-center text-[14px]">Saved to <Link href="/account" className="ml-1 underline underline-offset-2">your account</Link></p>
          ) : (
            <form action={saveFinderResult}>
              <input type="hidden" name="r" value={r} />
              <button className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink">Save my results</button>
            </form>
          )}
          <Link href="/finder" className={LINK}>Retake<span className="hidden lg:inline"> the finder</span></Link>
        </div>
      </section>

      {/* 02 Top match (254:1141) */}
      <section aria-labelledby="top-match" className="flex flex-col lg:flex-row">
        <Link href={`/p/${top.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-square bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:w-1/2">
          <Photo p={top} sizes="(min-width: 1024px) 50vw, 100vw" priority />
        </Link>
        <div className="flex flex-col justify-center gap-4 bg-panel px-4 py-10 lg:w-1/2 lg:gap-5 lg:py-16 lg:pr-24 lg:pl-20">
          <p className={cn(EYEBROW, "text-caramel")}>Your top match</p>
          <p className="flex items-center gap-2.5 text-[12px] font-medium tracking-[0.03em] uppercase">
            {top.family && <span aria-hidden className="size-2 rotate-45" style={{ background: top.family.gem }} />}
            {[top.family?.name, top.shelf === "own" ? "Our own perfume" : top.brandName].filter(Boolean).join(" · ")}
          </p>
          <h2 id="top-match" className="text-[26px] leading-[1.1] font-light tracking-[0.02em] uppercase lg:text-[44px]"><Name p={top} /></h2>
          {size && <p className="text-[16px] lg:text-[17px]">{[sizeLabel(size.sizeMl), naira(size.price)].join(" · ")}</p>}
          {res.reasons.length > 0 && (
            <div className="pt-3">
              <h3 className={EYEBROW}>Why it fits {gift ? "them" : "you"}</h3>
              <ul>
                {res.reasons.map((reason) => (
                  <li key={reason} className="flex items-center gap-3.5 border-b border-line py-3.5 text-[15px]">
                    <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-ink" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {size ? (
            <FinderAdd look="bar" variantIds={[size.id]} price={size.price} name={top.shelf === "own" ? top.name : `${top.brandName} ${top.displayName}`} />
          ) : (
            <p className="text-[15px] text-berry">Sold out in full size right now.</p>
          )}
          <Link href={`/p/${top.slug}`} className={cn(LINK, "self-start")}>See the full perfume</Link>
        </div>
      </section>

      {/* 03 Two more to compare (254:1168) */}
      {alternates.length > 0 && (
        <section aria-labelledby="compare" className="flex flex-col gap-6 px-4 py-12 lg:gap-10 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="compare" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">{alternates.length === 2 ? "Two more" : "One more"} to compare</h2>
            <p className="hidden text-[15px] text-soft lg:block">Close to your answers, each with one difference.</p>
          </div>
          <ul className="grid gap-8 lg:grid-cols-2 lg:gap-6">
            {alternates.map((p) => {
              const v = mainSize(p);
              const name = p.shelf === "own" ? p.name : `${p.brandName} ${p.displayName}`;
              return (
                <li key={p.id} className="flex flex-col lg:flex-row lg:border lg:border-line">
                  <Link href={`/p/${p.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-square shrink-0 bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:aspect-auto lg:h-[360px] lg:w-[46%]">
                    <Photo p={p} sizes="(min-width: 1024px) 320px, 100vw" />
                  </Link>
                  <div className="flex flex-1 flex-col gap-2 pt-4 lg:gap-3 lg:p-8">
                    <p className={cn(EYEBROW, "hidden text-soft lg:block")}>Also matches</p>
                    <h3 className="text-[15px] font-light tracking-[0.02em] uppercase lg:text-[22px]">
                      <Link href={`/p/${p.slug}`} className="hover:underline"><Name p={p} /></Link>
                    </h3>
                    {v && <p className="hidden text-[15px] lg:block">{sizeLabel(v.sizeMl)} · {naira(v.price)}</p>}
                    <p className="text-[14px] leading-[1.5] text-soft lg:text-[15px]">{differenceLine(top, p)}</p>
                    <div className="mt-2 lg:hidden">
                      <QuickAdd variantId={v?.id ?? null} price={v?.price ?? null} soldOut={!v} href={`/p/${p.slug}`} name={name} />
                    </div>
                    <div className="mt-auto hidden items-center gap-5 pt-4 lg:flex">
                      {v ? <FinderAdd look="outline" variantIds={[v.id]} name={name} /> : <span className="text-[14px] text-soft">Sold out</span>}
                      <Link href={`/p/${p.slug}`} className={LINK}>See perfume</Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 04 Sample your three (254:1197) */}
      <section aria-labelledby="samples" className="flex flex-col lg:flex-row">
        <div className="flex flex-col justify-center gap-5 bg-ink px-4 py-12 text-on-ink lg:w-1/2 lg:gap-[22px] lg:py-20 lg:pr-24 lg:pl-20">
          <p className={cn(EYEBROW, "text-[#e2b38a]")}>Not sure yet?</p>
          <h2 id="samples" className="text-[26px] leading-[1.05] font-light uppercase lg:text-[44px]">
            {samples.length === 3 ? "Try all three on skin first" : "Try them on skin first"}
          </h2>
          {samples.length > 0 ? (
            <>
              <p className="text-[15px] leading-[1.55] text-[#d8d2c8] lg:text-[16px]">
                A small sample of {samples.length === three.length ? `each of your ${numberWord(three.length)} matches` : "your matches that come in samples"}, sent together. Wear them for a few days, then buy the one you keep reaching for.
              </p>
              <ul>
                {samples.map(({ p, v }) => (
                  <li key={v.id} className="flex justify-between gap-4 border-b border-white/20 py-3.5 text-[14px] font-light tracking-[0.02em] uppercase">
                    <span><Name p={p} /></span>
                    <span className="shrink-0 text-[12px] font-medium text-[#d8d2c8]">{sizeLabel(v.sizeMl)} sample</span>
                  </li>
                ))}
              </ul>
              <FinderAdd look="on-ink" variantIds={samples.map((s) => s.v.id)} name={samples.length === 1 ? "Sample" : "Sample set"} className="items-stretch pt-2 sm:items-start">
                Add the sample{samples.length > 1 ? " set" : ""} · {naira(sampleTotal)}
              </FinderAdd>
            </>
          ) : (
            <>
              <p className="text-[15px] leading-[1.55] text-[#d8d2c8] lg:text-[16px]">
                These come in full bottles only, but every order includes two free samples of our own perfumes, and our discovery sets let you try several at once.
              </p>
              <Link href="/discovery" className="flex h-[52px] items-center justify-center self-stretch bg-canvas px-7 text-[13px] font-semibold tracking-[0.03em] text-ink uppercase hover:bg-panel sm:self-start">See the discovery sets</Link>
            </>
          )}
        </div>
        <div className="relative hidden lg:block lg:min-h-[640px] lg:w-1/2">
          <Image src={attar} alt="" fill sizes="50vw" className="object-cover" />
        </div>
      </section>
    </>
  );
}

function numberWord(n: number) {
  return ["zero", "one", "two", "three"][n] ?? String(n);
}
