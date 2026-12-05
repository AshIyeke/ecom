import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductPhoto } from "@/components/product/product-photo";
import { ProductCard } from "@/components/product/product-card";
import { AddBundleButton } from "@/components/product/add-bundle";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/content/json-ld";
import { getJournal, getJournalPost, type JournalPost } from "@/lib/data/journal";
import { getBundles, type BundleItem, type BundleView } from "@/lib/data/bundles";
import { getCatalogue, type ProductView } from "@/lib/data/catalogue";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AddOne } from "./add-one";
import { ShareLinks } from "./share-links";

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

export async function generateStaticParams() {
  return (await getJournal()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const post = await getJournalPost((await params).slug);
  if (!post) return {};
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.summary,
    alternates: { canonical: `/journal/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.summary, images: post.heroImage ? [post.heroImage] : undefined },
  };
}

/** "Kayali Vanilla" + "28", "Smoked Agarwood" + "07". */
function parts(p: ProductView) {
  if (p.shelf === "own") return { name: p.name, number: p.number };
  const [base, number] = p.displayName.split(" | ");
  return { name: `${p.brandName} ${base}`, number: number ?? null };
}

function Name({ p }: { p: ProductView }) {
  const n = parts(p);
  return (
    <p className="text-[15px] font-light tracking-[0.02em] uppercase">
      <b className="font-bold">{n.name}</b>
      {n.number && <> | {n.number}</>}
    </p>
  );
}

function SetPhoto({ i }: { i: BundleItem | undefined }) {
  const img = i?.product.image;
  return (
    <Link href={i ? `/p/${i.product.slug}` : "#"} tabIndex={-1} aria-hidden className="relative block aspect-[140/170] flex-1 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4,#efd2b0)] lg:w-35 lg:flex-none">
      {img && <ProductPhoto src={img.url} alt="" fill sizes="(min-width: 1024px) 140px, 45vw" className={img.url.startsWith("/") ? "object-cover" : "object-contain p-4 mix-blend-multiply"} />}
    </Link>
  );
}

/** A set row (Figma 304:1580), or the sold-out state (306:1559): the batch tag, the mist alone, an alert for the next batch. */
function SetRow({ set }: { set: BundleView }) {
  const mist = set.items.find((i) => i.role === "mist");
  const perfume = set.items.find((i) => i.role === "perfume");
  // Only the pair itself counts: an alternate mist being out doesn't stop the set.
  const pair = [mist, perfume].filter((i): i is BundleItem => !!i);
  const gone = pair.find((i) => i.variant.stock === "sold_out");
  const left = pair.find((i) => i !== gone && i.variant.stock !== "sold_out");
  return (
    <div className="flex flex-col gap-5 border-t border-ink pt-6 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex gap-2">
        <SetPhoto i={mist} />
        <SetPhoto i={perfume} />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        {mist && <Name p={mist.product} />}
        {perfume && <Name p={perfume.product} />}
        {gone ? (
          <>
            <p className={cn(EYEBROW, "self-start bg-peach px-2.5 py-1.5")}>
              {gone.product.shelf === "own" && gone.product.number ? `Batch ${gone.product.number} sold out` : "Sold out"}
            </p>
            <p className="text-[14px] leading-[1.5] text-soft">
              {gone.product.displayName} is gone.{left ? ` The ${left.role === "mist" ? "mist" : "perfume"} is still in stock on its own.` : ""}
            </p>
          </>
        ) : (
          <>
            {set.description && <p className="text-[14px] leading-[1.5] text-soft">{set.description}</p>}
            {set.price !== null && (
              <p className="flex items-center gap-2.5 pt-1.5">
                <span className="tabular text-[18px] font-medium">{naira(set.price)}</span>
                {set.listPrice !== null && set.listPrice > set.price && <s className="tabular text-[14px] text-soft">{naira(set.listPrice)}</s>}
              </p>
            )}
          </>
        )}
      </div>
      {gone ? (
        <div className="flex flex-col gap-3 lg:w-60">
          {left && <AddOne variantId={left.variant.id} name={`${parts(left.product).name}${parts(left.product).number ? ` | ${parts(left.product).number}` : ""}`} label={`Add ${left.product.shelf === "own" ? left.product.displayName : left.product.displayName.replace(/^Lovefest /, "")} · ${naira(left.variant.price)}`} />}
          <Link href={`/alerts/set?variant=${gone.variant.id}`} className={LINK}>
            {gone.product.shelf === "own" ? `Tell me about the next ${gone.product.family?.name?.split(" ")[0].toLowerCase() ?? ""} batch`.replace("  ", " ") : "Tell me when it's back"}
          </Link>
        </div>
      ) : (
        <AddBundleButton slug={set.slug} label="Add set" name={set.name} className="shrink-0" buttonClassName="w-full lg:w-auto" />
      )}
    </div>
  );
}

function Related({ post }: { post: JournalPost }) {
  return (
    <article className="flex gap-4 lg:gap-6">
      <Link href={`/journal/${post.slug}`} tabIndex={-1} aria-hidden className="relative size-28 shrink-0 overflow-hidden bg-panel lg:size-60">
        {post.cardImage && <ProductPhoto src={post.cardImage} alt="" fill sizes="(min-width: 1024px) 240px, 112px" className={post.cardImage.startsWith("http") ? "object-contain p-3" : "object-cover"} />}
      </Link>
      <div className="flex flex-col justify-center gap-3">
        <p className={cn(EYEBROW, "flex gap-4")}>
          <span className="text-caramel">{post.topic}</span>
          {post.readMinutes && <span className="text-soft">{post.readMinutes} min read</span>}
        </p>
        <h3 className="text-[18px] leading-[1.2] font-light uppercase lg:text-[22px]">
          <Link href={`/journal/${post.slug}`} className="hover:underline">{post.title}</Link>
        </h3>
        <Link href={`/journal/${post.slug}`} className={cn(LINK, "self-start")} aria-label={`Read the guide: ${post.title}`}>Read the guide</Link>
      </div>
    </article>
  );
}

/** A journal guide (Figma 304:1516 / 305:1607): header, hero photo, numbered steps, pull quote, the sets or bottles it uses, contents rail with share, read next. */
export default async function JournalArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, all, sets, catalogue] = await Promise.all([getJournalPost(slug), getJournal(), getBundles("layering"), getCatalogue()]);
  if (!post) notFound();

  const pairs = post.bundleSlugs.flatMap((s) => sets.filter((b) => b.slug === s));
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const bottles = pairs.length ? [] : post.productIds.flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []));
  const toc = [
    ...post.steps.map((s, i) => ({ id: `step-${i + 1}`, label: s.title })),
    ...(pairs.length ? [{ id: "pairs", label: "The pairs we sell" }] : bottles.length ? [{ id: "bottles", label: "Bottles in this guide" }] : []),
  ];
  const others = all.filter((p) => p.slug !== post.slug).slice(0, 2);
  const pct = pairs[0]?.discountPct;
  const path = `/journal/${post.slug}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.summary,
          datePublished: post.publishedAt ?? undefined,
          author: { "@type": "Organization", name: "Oud & Origin" },
          image: post.heroImage ? `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}${post.heroImage}` : undefined,
        }}
      />
      <Breadcrumbs items={[{ href: "/journal", label: "Journal" }, { label: post.title }]} className="px-4 pt-4 lg:px-16" />

      <header className="flex flex-col gap-5 px-4 pt-6 pb-8 lg:gap-6 lg:px-16 lg:pt-12 lg:pb-12">
        <p className={cn(EYEBROW, "flex gap-4")}>
          <Link href={`/journal?topic=${post.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="text-caramel hover:underline">{post.topic}</Link>
          {post.readMinutes && <span className="text-soft">{post.readMinutes} min read</span>}
        </p>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:gap-16">
          <h1 className="flex-1 text-[36px] leading-[1.05] font-light uppercase lg:max-w-212 lg:text-[80px]">{post.title}</h1>
          <p className="text-[15px] leading-[1.55] text-soft lg:w-100 lg:shrink-0 lg:text-[16px]">{post.summary}</p>
        </div>
      </header>

      {post.heroImage && (
        <div className="px-0 lg:px-16">
          <div className="relative aspect-[4/3] overflow-hidden bg-panel lg:aspect-auto lg:h-140">
            <ProductPhoto src={post.heroImage} alt="" fill priority sizes="(min-width: 1024px) 1312px, 100vw" className="object-cover" />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-12 px-4 pt-10 pb-14 lg:flex-row lg:gap-28 lg:px-16 lg:pt-20 lg:pb-24">
        <article className="flex min-w-0 flex-col gap-10 lg:w-190 lg:shrink-0 lg:gap-14">
          {post.intro && <p className="text-[18px] leading-[1.5] font-light lg:text-[20px]">{post.intro}</p>}

          {post.steps.length > 0 && (
            <ol className="flex flex-col">
              {post.steps.map((s, i) => (
                <li key={s.title} id={`step-${i + 1}`} className="flex scroll-mt-28 gap-5 border-t border-line py-6 lg:gap-8 lg:py-7">
                  <span aria-hidden className="w-10 shrink-0 text-[32px] leading-none font-light text-caramel lg:w-14 lg:text-[40px]">{String(i + 1).padStart(2, "0")}</span>
                  <div className="flex flex-col gap-2.5">
                    <h2 className="text-[18px] font-light uppercase lg:text-[22px]">{s.title}</h2>
                    <p className="text-[15px] leading-[1.6] text-soft lg:text-[16px]">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {post.quote && (
            <blockquote className="bg-peach p-6 lg:p-10">
              <p className="text-[26px] leading-[1.05] font-light uppercase lg:text-[36px]">{post.quote}</p>
            </blockquote>
          )}

          {pairs.length > 0 && (
            <section id="pairs" aria-labelledby="pairs-title" className="flex scroll-mt-28 flex-col gap-6">
              <p className={cn(EYEBROW, "text-caramel")}>The pairs we sell</p>
              <h2 id="pairs-title" className="text-[28px] leading-[1.05] font-light uppercase lg:text-[36px]">
                {pairs.length === 1 ? "One layering set" : `${pairs.length === 2 ? "Two" : pairs.length} layering sets`}{pct ? `, ${pct}% off` : ""}
              </h2>
              {pairs.map((s) => <SetRow key={s.slug} set={s} />)}
            </section>
          )}

          {bottles.length > 0 && (
            <section id="bottles" aria-labelledby="bottles-title" className="flex scroll-mt-28 flex-col gap-6">
              <p className={cn(EYEBROW, "text-caramel")}>Bottles in this guide</p>
              <h2 id="bottles-title" className="text-[28px] leading-[1.05] font-light uppercase lg:text-[36px]">Smell what you just read</h2>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 lg:gap-6">
                {bottles.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              <p className="text-[14px] text-soft">
                Not ready for a full bottle? <Link href="/discovery" className="text-ink underline underline-offset-2">Try samples first</Link>.
                {bottles.some((b) => b.variants.some((v) => v.isSample)) ? ` Most come in ${sizeLabel(2)} too.` : ""}
              </p>
            </section>
          )}

          <ShareLinks path={path} title={post.title} className="border-t border-line pt-6 lg:hidden" />
        </article>

        <aside aria-label="In this guide" className="hidden lg:block lg:flex-1">
          <div className="sticky top-28 flex flex-col gap-5 bg-panel p-7">
            <p className={cn(EYEBROW, "text-soft")}>In this guide</p>
            <ol className="flex flex-col gap-5">
              {toc.map((t, i) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="flex gap-3.5 text-[14px] hover:underline">
                    <span className="tabular text-[12px] text-caramel">{String(i + 1).padStart(2, "0")}</span>
                    {t.label}
                  </a>
                </li>
              ))}
            </ol>
            <ShareLinks path={path} title={post.title} className="border-t border-line pt-5" />
          </div>
        </aside>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="next-title" className="border-t border-line px-4 py-12 lg:px-16 lg:py-20">
          <div className="flex items-end justify-between gap-6 pb-8 lg:pb-10">
            <div className="flex flex-col gap-3.5">
              <p className={cn(EYEBROW, "text-caramel")}>Read next</p>
              <h2 id="next-title" className="text-[28px] leading-[1.05] font-light uppercase lg:text-[48px]">More guides</h2>
            </div>
            <Link href="/journal" className={LINK}>All guides</Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {others.map((p) => <Related key={p.slug} post={p} />)}
          </div>
        </section>
      )}
    </>
  );
}
