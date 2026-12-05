import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { HashtagBand } from "@/components/content/hashtag-band";

export const metadata: Metadata = {
  title: "Our story",
  description: "Oud & Origin is a perfume shop on Awolowo Road, Ikoyi: our own perfumes blended in small harvest batches, and designer brands we would wear ourselves.",
  alternates: { canonical: "/about" },
};

const btn = "flex h-[52px] items-center justify-center px-7 text-btn-lg transition-colors";
const solid = `${btn} bg-ink text-on-ink hover:bg-[#33332f]`;
const outline = `${btn} border border-ink text-ink hover:bg-ink hover:text-on-ink`;
const link = "self-start text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

const COLUMNS = [
  { n: "01", title: "Our own perfumes", href: "/our-perfumes", img: "/images/products/smoked-agarwood-07.jpg", text: "Blended by us from resins, woods and oils. Each batch is small and its label carries the harvest it came from.", cta: "Shop our own" },
  { n: "02", title: "Designer brands", href: "/designer-brands", img: "/images/about/kayali-vanilla.jpg", text: "Perfumes from houses we stock, each bottle checked before it reaches the shelf.", cta: "How we check bottles", ctaHref: "/authenticity" },
  { n: "03", title: "The atelier", href: "#visit", img: "/images/about/attar.jpg", text: "Come in, smell the batches on paper and skin, and leave with the one you keep coming back to.", cta: "Plan a visit" },
];

const STEPS = [
  ["Source", "Resins, woods and oils, chosen for each batch."],
  ["Blend", "Each formula is blended at the atelier, in small amounts."],
  ["Rest", "The blend sits before bottling so the notes settle together."],
  ["Bottle and stamp", "Every bottle gets a label with its batch and harvest, so you know which one you are wearing."],
];

const BOTTLES = ["/images/about/house-bottle.jpg", "/images/products/cambodi-rain-11.jpg", "/images/products/amber-meridian-03.jpg"];

/** Our story (Figma 223:768 / 224:781): hero, three shelves, how a batch is made, statement, visit, hashtag band. */
export default async function About() {
  const s = await getSettings();
  const where = s.atelier?.address ?? "Awolowo Road, Ikoyi";
  const maps = `https://maps.google.com/?q=${encodeURIComponent(`${where}, Lagos`)}`;
  return (
    <>
      <section className="flex flex-col-reverse lg:flex-row">
        <div className="flex flex-col justify-end gap-5 bg-peach px-4 py-10 lg:aspect-square lg:w-1/2 lg:gap-6 lg:py-18 lg:pr-18 lg:pl-12">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Our story</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]" data-reveal>Perfume chosen in Lagos, some of it made here</h1>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">
            Oud &amp; Origin is a perfume shop on {where}. We blend our own perfumes in small harvest batches, and we stock designer brands we would wear ourselves.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:gap-4">
            <Link href="/our-perfumes" className={solid}>Shop our perfumes</Link>
            <a href="#visit" className={outline}>Visit the atelier</a>
          </div>
        </div>
        <div className="relative aspect-square lg:w-1/2">
          <Image src="/images/about/hands.jpg" alt="Hands holding fresh flowers for a blend" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <section aria-labelledby="what-we-do" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="what-we-do" className="text-h2" data-reveal>Three things under one roof</h2>
          <p className="text-[14px] text-soft lg:text-[15px]">Every bottle on our shelves is one of these.</p>
        </div>
        <div className="grid gap-10 lg:grid-cols-3 lg:gap-6">
          {COLUMNS.map((c) => (
            <div key={c.n} className="flex flex-col gap-4">
              <div className="relative aspect-[432/440] overflow-hidden bg-panel">
                <Image src={c.img} alt="" fill sizes="(min-width: 1024px) 30vw, 100vw" className="object-cover" />
              </div>
              <h3 className="flex items-baseline gap-3 pt-2">
                <span className="text-[13px] text-caramel">{c.n}</span>
                <Link href={c.href} className="text-[20px] leading-[1.05] font-light uppercase hover:underline lg:text-[22px]">{c.title}</Link>
              </h3>
              <p className="text-[15px] leading-[1.5] text-soft">{c.text}</p>
              <Link href={c.ctaHref ?? c.href} className={link}>{c.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      <section id="harvests" aria-labelledby="batch" className="flex scroll-mt-24 flex-col bg-ink text-on-ink lg:flex-row">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-190 lg:w-1/2">
          <Image src="/images/about/incense-smoke.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center gap-7 px-4 py-12 lg:w-1/2 lg:py-24 lg:pr-12 lg:pl-18">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">The harvest</p>
          <h2 id="batch" className="text-h2" data-reveal>How a batch is made</h2>
          <ol className="flex flex-col gap-7">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-6 border-t border-on-ink/20 pt-5">
                <span className="text-[14px] text-[#e2b38a]">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1.5 text-[15px]">
                  <p className="font-medium tracking-[0.03em] uppercase">{t}</p>
                  <p className="leading-[1.5] text-[#d8d2c8]">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="flex flex-col items-center gap-6 px-4 py-14 text-center lg:gap-7 lg:px-12 lg:py-30">
        <p className="max-w-275 text-[34px] leading-[1.05] font-light uppercase lg:text-[64px]" data-reveal>Every bottle says which batch it came from.</p>
        <p className="text-[15px] text-soft lg:text-[17px]">Look on the label: the harvest stamp names the batch, so a perfume you love can be found again.</p>
        <div tabIndex={0} role="region" aria-label="Bottles from three batches" className="flex w-full snap-x scroll-px-4 gap-3 overflow-x-auto pt-4 max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] max-lg:px-4 lg:w-auto lg:gap-6 lg:pt-6">
          {BOTTLES.map((src) => (
            <div key={src} className="relative aspect-[4/5] w-[70%] shrink-0 snap-start overflow-hidden bg-panel lg:w-80">
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 320px, 70vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section id="visit" aria-labelledby="visit-title" className="flex scroll-mt-24 flex-col-reverse bg-panel lg:flex-row">
        <div className="flex flex-col justify-center gap-5 px-4 py-12 lg:min-h-155 lg:w-1/2 lg:py-24 lg:pr-18 lg:pl-12">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Visit</p>
          <h2 id="visit-title" className="text-[30px] leading-[1.05] font-light uppercase lg:text-[48px]">{where}</h2>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">Smell the current batches, try designer bottles on skin, and collect orders you placed online.</p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:gap-4">
            <a href={maps} target="_blank" rel="noopener noreferrer" className={solid}>Get directions</a>
            <Link href="/contact" className={outline}>Message us</Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
          <Image src="/images/about/atelier-burner.jpg" alt="Incense burning at the atelier" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <HashtagBand samples={s.samples?.free_per_order ?? 2} />
    </>
  );
}
