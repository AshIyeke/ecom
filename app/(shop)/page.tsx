import Link from "next/link";
import { getCatalogue, getFamilies, getHarvests, applyFilters } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { ProductGrid } from "@/components/product/product-card";
import { Section, SectionHeading } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { HeroEnter } from "@/components/motion/motion-provider";
import { naira } from "@/lib/format";
import { JsonLd } from "@/components/content/json-ld";

export const metadata = { alternates: { canonical: "/" } };
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const revalidate = 60;

export default async function Home() {
  const [catalogue, families, harvests, settings] = await Promise.all([getCatalogue(), getFamilies(), getHarvests(), getSettings()]);
  const own = applyFilters(catalogue, { shelf: "own" }, []).filter((p) => p.type === "perfume").slice(0, 4);
  const bestsellers = applyFilters(catalogue, { sort: "bestselling", inStock: true }, []).filter((p) => p.isBestseller).slice(0, 8);
  const sameDay = settings.delivery?.methods?.find((m) => m.id === "same-day");
  const samples = settings.samples?.free_per_order ?? 2;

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
      {/* Hero: flat peach, one heading, two actions. */}
      <section className="bg-peach px-edge pt-16 pb-14 lg:pt-28 lg:pb-24">
        <HeroEnter className="max-w-[1100px]">
          <p data-hero-part className="text-eyebrow">Perfume house · Lagos</p>
          <h1 data-hero-part className="text-hashtag mt-5">Oud, from where it grows</h1>
          <p data-hero-part className="text-body-lg mt-6 max-w-xl text-soft">
            Our own perfumes from single-origin agarwood, numbered by batch. Beside them, the designer brands we stand behind. One bag for both.
          </p>
          <div data-hero-part className="mt-8 flex flex-wrap gap-3">
            <Button asChild><Link href="/our-perfumes">Our perfumes</Link></Button>
            <Button asChild variant="secondary"><Link href="/designer-brands">Designer brands</Link></Button>
          </div>
        </HeroEnter>
      </section>

      {/* Shortcuts by family */}
      <Section>
        <SectionHeading eyebrow="Start with a mood" title="Shop by scent family" href="/finder" linkLabel="Take the scent quiz" />
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {families.map((f) => (
            <li key={f.id}>
              <Link href={`/families/${f.id}`} className="group flex h-full flex-col justify-between gap-6 border border-line p-5 transition-colors hover:border-ink">
                <span aria-hidden className="size-3 rounded-full" style={{ backgroundColor: f.gem }} />
                <span>
                  <span className="block text-body-lg font-medium">{f.name}</span>
                  {f.key_notes?.length ? <span className="mt-1 block text-meta font-normal text-soft">{f.key_notes.slice(0, 3).join(", ")}</span> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {own.length > 0 && (
        <Section panel>
          <SectionHeading eyebrow="Made by us" title="Our perfumes" href="/our-perfumes" />
          <ProductGrid products={own} />
        </Section>
      )}

      {bestsellers.length > 0 && (
        <Section>
          <SectionHeading eyebrow="What Lagos is wearing" title="Bestsellers" href="/bestsellers" />
          <ProductGrid products={bestsellers} ranked />
        </Section>
      )}

      {/* Harvest strip */}
      {harvests.length > 0 && (
        <section className="bg-ink px-edge py-section text-on-ink">
          <p className="text-eyebrow text-on-ink-soft" data-reveal>Origin · Batch · Harvest</p>
          <h2 className="text-h2 mt-3 max-w-3xl" data-reveal>Every bottle of ours names the trees it came from</h2>
          <ul className="mt-10 grid gap-px bg-white/10 md:grid-cols-2 lg:grid-cols-4">
            {harvests.map((h) => (
              <li key={h.id} className="bg-ink p-6" data-reveal>
                <p className="text-meta text-on-ink-soft">{h.batch ? `Batch ${h.batch}` : h.status === "resting" ? "Resting" : "Planned"}</p>
                <p className="text-title mt-3">{h.region}</p>
                <p className="mt-1 text-body text-on-ink-soft">
                  {[h.country, h.harvest_year && `harvested ${h.harvest_year}`, h.rested_years && `rested ${h.rested_years} years`].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Promises */}
      <Section>
        <ul className="grid gap-8 md:grid-cols-3">
          <li data-reveal>
            <h2 className="text-eyebrow">Delivery</h2>
            <p className="text-title mt-3">Same day across Lagos</p>
            <p className="mt-2 text-body text-soft">
              {sameDay ? `${naira(sameDay.fee_ngn)} when you order by ${settings.delivery.same_day_cutoff}.` : "Order by the afternoon cut-off."} Nationwide in two to four days.
            </p>
          </li>
          <li data-reveal>
            <h2 className="text-eyebrow">Samples</h2>
            <p className="text-title mt-3">{samples} free with every order</p>
            <p className="mt-2 text-body text-soft">Pick them at checkout. Try before you commit to a full bottle.</p>
          </li>
          <li data-reveal>
            <h2 className="text-eyebrow">Authenticity</h2>
            <p className="text-title mt-3">Sealed, sourced, traceable</p>
            <p className="mt-2 text-body text-soft">
              Designer bottles bought from the brands and their distributors. <Link href="/authenticity" className="underline underline-offset-2">How we check</Link>
            </p>
          </li>
        </ul>
      </Section>

      <section className="bg-peach px-edge py-section text-center">
        <p className="text-hashtag" data-reveal>#OudAndOrigin</p>
      </section>
    </>
  );
}
