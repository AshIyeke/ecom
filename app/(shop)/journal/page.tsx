import type { Metadata } from "next";
import Link from "next/link";
import { ProductPhoto } from "@/components/product/product-photo";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { BTN_SOLID } from "@/components/content/questions";
import { getJournal, productName, topicSlug, type JournalPost } from "@/lib/data/journal";
import { getCatalogue } from "@/lib/data/catalogue";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "The journal",
  description: "Short, practical guides from our Ikoyi atelier: how to layer, what oud actually is, and how to make a scent last in the heat.",
  alternates: { canonical: "/journal" },
};

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

function Meta({ post }: { post: JournalPost }) {
  return (
    <p className={cn(EYEBROW, "flex gap-4")}>
      <span className="text-caramel">{post.topic}</span>
      {post.readMinutes && <span className="text-soft">{post.readMinutes} min read</span>}
    </p>
  );
}

function Photo({ src, sizes, priority, contain }: { src: string | null; sizes: string; priority?: boolean; contain?: boolean }) {
  if (!src) return <div className="absolute inset-0 bg-panel" />;
  return <ProductPhoto src={src} alt="" fill priority={priority} sizes={sizes} className={contain ? "object-contain p-10 lg:p-16" : "object-cover"} />;
}

/** The journal (Figma 303:1503 / 305:1529, filtered state 306:1559): masthead, topic chips, featured guide, more guides. */
export default async function JournalPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [{ topic }, posts, catalogue] = await Promise.all([searchParams, getJournal(), getCatalogue()]);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const uses = (post: JournalPost) => post.productIds.flatMap((id) => (byId.get(id) ? [productName(byId.get(id)!)] : [])).join(", ");

  const topics = [...new Map(posts.map((p) => [topicSlug(p.topic), p.topic])).entries()].map(([slug, label]) => ({ slug, label, n: posts.filter((p) => topicSlug(p.topic) === slug).length }));
  const active = topics.find((t) => t.slug === topic);
  const shown = active ? posts.filter((p) => topicSlug(p.topic) === active.slug) : posts;
  const featured = active ? null : shown.find((p) => p.featured) ?? null;
  const rest = shown.filter((p) => p !== featured);

  const chip = (href: string, label: string, n: number, on: boolean, short?: string) => (
    <Link
      key={href}
      href={href}
      scroll={false}
      aria-current={on ? "page" : undefined}
      className={cn("flex shrink-0 items-center gap-2 border border-ink px-3 py-2.5 text-[12px] lg:px-4", on ? "bg-ink text-on-ink" : "text-ink hover:bg-panel")}
    >
      <span className="font-medium tracking-[0.03em] uppercase">
        {short ? <><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{label}</span></> : label}
      </span>
      <span className={on ? "text-[#d8d2c8]" : "text-soft"}>{n}</span>
    </Link>
  );

  return (
    <>
      <Breadcrumbs items={[{ label: "Journal" }]} className="px-4 pt-4 lg:px-16" />

      <section className="flex flex-col gap-5 px-4 pt-6 pb-8 lg:flex-row lg:items-end lg:gap-16 lg:px-16 lg:pt-18 lg:pb-12">
        <div className="flex flex-1 flex-col gap-4 lg:gap-5">
          <p className={cn(EYEBROW, "text-caramel")}>The journal</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[80px]">Guides to wearing perfume in Lagos</h1>
        </div>
        {!active && (
          <p className="text-[15px] leading-[1.55] text-soft lg:w-100 lg:shrink-0 lg:text-[16px]">
            Short, practical guides from our Ikoyi atelier: how to layer, what oud actually is, and how to make a scent last in the heat. Every guide links to the bottles it uses.
          </p>
        )}
      </section>

      <nav aria-label="Topics" className="flex gap-2 overflow-x-auto px-4 lg:px-16">
        {chip("/journal", "All guides", posts.length, !active, "All")}
        {topics.map((t) => chip(`/journal?topic=${t.slug}`, t.label, t.n, active?.slug === t.slug, t.label.split(" ")[0]))}
      </nav>
      {active && (
        <p className="flex items-center justify-between px-4 pt-5 text-[13px] text-soft lg:px-16">
          <span>{shown.length} {shown.length === 1 ? "guide" : "guides"} on {active.label.toLowerCase()}</span>
          <Link href="/journal" scroll={false} className={LINK}>Clear</Link>
        </p>
      )}

      {featured && (
        <section aria-labelledby="featured-title" className="px-4 pt-6 pb-12 lg:px-16 lg:pt-10 lg:pb-24">
          <article className="flex flex-col bg-peach lg:flex-row">
            <Link href={`/journal/${featured.slug}`} tabIndex={-1} aria-hidden className="relative aspect-[4/3] lg:aspect-auto lg:h-150 lg:w-[58%] lg:shrink-0">
              <Photo src={featured.cardImage} priority sizes="(min-width: 1024px) 760px, 100vw" contain={!!featured.cardImage?.startsWith("http")} />
            </Link>
            <div className="flex flex-1 flex-col gap-4 p-6 lg:gap-5 lg:p-14">
              <Meta post={featured} />
              <h2 id="featured-title" className="text-[28px] leading-[1.05] font-light uppercase lg:text-[48px]">
                <Link href={`/journal/${featured.slug}`} className="hover:underline">{featured.title}</Link>
              </h2>
              <p className="text-[15px] leading-[1.55] text-soft lg:text-[16px]">{featured.summary}</p>
              {uses(featured) && (
                <div className="mt-2 flex flex-col gap-2.5 border-t border-ink pt-5 lg:mt-8">
                  <p className={cn(EYEBROW, "text-soft")}>Bottles in this guide</p>
                  <p className="text-[14px] leading-[1.5]">{uses(featured)}</p>
                </div>
              )}
              <Link href={`/journal/${featured.slug}`} className={cn(BTN_SOLID, "self-start")}>Read the guide</Link>
            </div>
          </article>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="more-title" className={cn("px-4 pb-14 lg:px-16 lg:pb-26", active && "pt-6 lg:pt-10")}>
          {!active && (
            <div className="flex flex-col gap-3.5 border-t border-line pt-10 pb-8 lg:pt-14 lg:pb-10">
              <p className={cn(EYEBROW, "text-caramel")}>More guides</p>
              <h2 id="more-title" className="text-[28px] leading-[1.05] font-light uppercase lg:text-[48px]">Start with the basics</h2>
            </div>
          )}
          {active && <h2 id="more-title" className="sr-only">{active.label} guides</h2>}
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-6">
            {rest.map((post) => (
              <article key={post.slug} className="flex flex-col gap-4">
                <Link href={`/journal/${post.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-[4/3] overflow-hidden bg-panel lg:aspect-auto lg:h-110">
                  <Photo src={post.cardImage} sizes="(min-width: 1024px) 644px, 100vw" contain={!!post.cardImage?.startsWith("http")} />
                </Link>
                <div className="pt-2"><Meta post={post} /></div>
                <h3 className="text-[22px] leading-[1.1] font-light uppercase lg:text-[28px]">
                  <Link href={`/journal/${post.slug}`} className="hover:underline">{post.title}</Link>
                </h3>
                <p className="text-[15px] leading-[1.5] text-soft">{post.summary}</p>
                {uses(post) && <p className="hidden text-[13px] leading-[1.5] text-soft lg:block">Uses: {uses(post)}</p>}
                <Link href={`/journal/${post.slug}`} className={cn(LINK, "self-start")} aria-label={`Read the guide: ${post.title}`}>Read the guide</Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
