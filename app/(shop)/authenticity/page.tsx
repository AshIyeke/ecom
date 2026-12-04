import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCatalogue, getHarvests } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { BTN_OUTLINE, BTN_SOLID, Questions } from "@/components/content/questions";

export const metadata: Metadata = {
  title: "Authenticity",
  description: "Every designer bottle at Oud & Origin is checked by hand at the atelier before it is listed. Our own perfumes carry a harvest stamp you can look up.",
  alternates: { canonical: "/authenticity" },
};

const solid = BTN_SOLID;
const outline = BTN_OUTLINE;

const CHECKS = [
  ["Batch code", "The code on the bottle matches the code on the box.", "/images/about/house-bottle.jpg"],
  ["Seal and wrap", "Cellophane folds and box seals look as the house makes them.", "/images/products/amber-meridian-03.jpg"],
  ["Cap and sprayer", "The cap fits clean, the sprayer gives a fine, even mist.", "/images/products/cambodi-rain-11.jpg"],
  ["Colour and scent", "The juice colour and opening match a bottle we know is genuine.", "/images/about/kayali-vanilla.jpg"],
] as const;

/** "H07-2611", "h07", "07" or "7" → "07". */
function batchFrom(code: string): string | null {
  const m = code.trim().toUpperCase().match(/^H?\s*(\d{1,3})(?:\s*-\s*\d+)?$/);
  return m ? m[1].padStart(2, "0") : null;
}

/** Authenticity (Figma 225:796 / 226:809): hero, four checks, harvest batch lookup, promise, questions. */
export default async function Authenticity({ searchParams }: { searchParams: Promise<{ batch?: string }> }) {
  const { batch: query } = await searchParams;
  const [s, harvests, catalogue] = await Promise.all([getSettings(), getHarvests(), getCatalogue()]);
  const where = s.atelier?.address ?? "Awolowo Road, Ikoyi";
  const town = where.split(",").at(-1)?.trim() ?? where;

  const code = query?.trim().toUpperCase().slice(0, 20) ?? "";
  const batch = code ? batchFrom(code) : null;
  const harvest = batch ? harvests.find((h) => h.batch === batch) : undefined;
  const product = harvest ? catalogue.find((p) => p.harvestId === harvest.id && p.shelf === "own") : undefined;

  const faqs: [string, React.ReactNode][] = [
    ["Why are some designer prices lower than abroad?", "Prices follow what we pay and the naira rate on the day we buy."],
    ["Do you sell testers or unboxed bottles?", "No. Every designer bottle we sell is boxed and sealed. Testers stay at the atelier for you to try on skin."],
    ["Can I see the box before I buy?", <>Yes. Come to the atelier on {where} and we will open the drawer for you, or message us and we will send photos of the box and its batch code.</>],
    ["How do I spot a fake bought elsewhere?", <>Compare the batch code on the box with the one on the bottle, look at the cellophane folds and the sprayer, and smell it next to a bottle you trust. Not sure? <Link href="/contact">Message us</Link> with photos and we will tell you what we see. {s.store.not_affiliated_line}</>],
  ];

  return (
    <>
      <section className="flex flex-col lg:flex-row">
        <div className="relative aspect-square lg:aspect-auto lg:min-h-170 lg:w-1/2">
          <Image src="/images/about/designer-flacon.jpg" alt="A designer perfume bottle" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center gap-5 bg-panel px-4 py-10 lg:w-1/2 lg:gap-6 lg:py-18 lg:pr-12 lg:pl-18">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Authenticity</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]" data-reveal>Authentic perfume, checked by hand</h1>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">
            Every designer bottle is checked at the atelier before it goes on the shelf. Our own perfumes carry a harvest stamp you can look up.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:gap-4">
            <a href="#check-a-batch" className={solid}>Check a batch</a>
            <Link href="/contact" className={outline}>Ask about a bottle</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="checks" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="checks" className="text-h2" data-reveal>Four checks on every designer bottle</h2>
          <p className="text-[14px] text-soft lg:text-[15px]">Done at the atelier before a bottle is listed.</p>
        </div>
        <ol className="grid grid-cols-2 gap-x-2 gap-y-8 lg:grid-cols-4 lg:gap-6">
          {CHECKS.map(([t, d, img], i) => (
            <li key={t} className="flex flex-col gap-3.5">
              <div className="relative aspect-[318/340] overflow-hidden bg-panel">
                <Image src={img} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
              </div>
              <h3 className="flex items-baseline gap-3 pt-1.5">
                <span className="text-[13px] text-caramel">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[15px] font-light uppercase lg:text-[18px]">{t}</span>
              </h3>
              <p className="text-[14px] leading-[1.5] text-soft lg:text-[15px]">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="check-a-batch" aria-labelledby="batch-title" className="flex scroll-mt-24 flex-col lg:flex-row">
        <div className="flex flex-col gap-5 bg-ink px-4 py-12 text-on-ink lg:w-1/2 lg:py-24 lg:pr-18 lg:pl-12">
          <p className="text-[11px] font-medium tracking-[0.05em] text-[#e2b38a] uppercase">Our own perfumes</p>
          <h2 id="batch-title" className="text-h2">Check a harvest batch</h2>
          <p className="text-[15px] leading-[1.5] text-[#d8d2c8] lg:text-[16px]">
            Find the code under the harvest stamp on the label. Enter it to see which batch your bottle came from.
          </p>
          <form action="/authenticity#check-a-batch" className="flex pt-2">
            <label htmlFor="batch" className="sr-only">Batch code</label>
            <input
              id="batch"
              name="batch"
              defaultValue={code}
              placeholder="H07-2611"
              autoComplete="off"
              autoCapitalize="characters"
              required
              className="h-[52px] min-w-0 flex-1 border border-on-ink/40 bg-transparent px-4 text-[15px] text-on-ink placeholder:text-on-ink/50"
            />
            <button type="submit" className="flex h-[52px] items-center justify-center bg-canvas px-7 text-btn-lg text-ink hover:bg-peach">Check</button>
          </form>
        </div>
        <div className="flex flex-col justify-center bg-peach px-4 py-10 lg:w-1/2 lg:py-24 lg:pr-12 lg:pl-18" aria-live="polite">
          {code && !harvest ? (
            <div className="flex flex-col gap-2 bg-canvas p-6">
              <p className="text-[11px] font-medium tracking-[0.05em] text-berry uppercase">No batch {code}</p>
              <p className="text-[15px] leading-[1.5]">
                We don&rsquo;t know that code. Check the label again, or{" "}
                <Link href="/contact" className="underline underline-offset-2">message us</Link> with a photo of it and we will look.
              </p>
            </div>
          ) : (
            (() => {
              const h = harvest ?? harvests.find((x) => x.batch === "07") ?? harvests[0];
              const p = product ?? catalogue.find((x) => x.harvestId === h?.id && x.shelf === "own");
              if (!h) return null;
              return (
                <div className="flex items-center gap-4 bg-canvas p-4 sm:gap-6 sm:p-6">
                  <div className="relative h-[125px] w-25 shrink-0 overflow-hidden bg-panel sm:h-[150px] sm:w-30">
                    {p?.image && <Image src={p.image.url} alt="" fill sizes="120px" className="object-cover" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">
                      {harvest ? `Genuine · batch ${code}` : "Example · batch H07-2611"}
                    </p>
                    {p && (
                      <p className="text-[15px] font-light tracking-[0.03em] uppercase sm:text-[16px]">
                        <Link href={`/p/${p.slug}`} className="hover:underline">
                          <span className="font-semibold">{p.displayName.split(" | ")[0]}</span>
                          {p.displayName.includes(" | ") && ` | ${p.displayName.split(" | ")[1]}`}
                        </Link>
                      </p>
                    )}
                    <dl className="flex flex-col text-[13px]">
                      {[
                        ["Harvest", [h.region, h.harvest_year].filter(Boolean).join(", ")],
                        ["Bottled at", `The atelier, ${town}`],
                        ...(h.bottles ? [["Bottles in batch", String(h.bottles)]] : []),
                        ...(h.status === "resting" ? [["Status", "Still resting"]] : []),
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 border-t border-line py-2">
                          <dt className="text-soft">{k}</dt>
                          <dd className="text-right">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </section>

      <section className="flex flex-col items-center gap-6 px-4 py-14 text-center lg:px-12 lg:py-28">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Our promise</p>
        <p className="max-w-260 text-[30px] leading-[1.05] font-light uppercase lg:text-[52px]" data-reveal>
          If a bottle we sold is not genuine, you get every naira back.
        </p>
        <p className="max-w-217 text-[15px] text-soft lg:text-[17px]">
          Bring it to the atelier or send us photos. We look at it with you and refund in full if it fails our checks.
        </p>
        <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row sm:gap-4">
          <Link href="/contact" className={solid}>Message us</Link>
          <Link href="/about#visit" className={outline}>Visit the atelier</Link>
        </div>
      </section>

      <Questions id="questions" title="Questions about authenticity" items={faqs} />
    </>
  );
}
