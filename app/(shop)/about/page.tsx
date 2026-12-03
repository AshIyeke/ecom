import type { Metadata } from "next";
import Link from "next/link";
import { getHarvests } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { ContentPage, ContentSection, Facts } from "@/components/content/content-page";

export const metadata: Metadata = {
  title: "Our story",
  description: "Oud & Origin is a Lagos perfume house: our own perfumes from single-origin oud, numbered by harvest, and the designer brands we stand behind.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const [harvests, s] = await Promise.all([getHarvests(), getSettings()]);
  return (
    <ContentPage
      eyebrow="Oud & Origin"
      crumb="Our story"
      title="A perfume house in Lagos"
      intro={<p>Two shelves, one bag: perfumes we make ourselves from single-origin oud, and the designer bottles we would wear.</p>}
      toc={[
        { id: "our-perfumes", label: "Our perfumes" },
        { id: "harvests", label: "The harvests" },
        { id: "designer", label: "The designer shelf" },
        { id: "atelier", label: "The atelier" },
      ]}
    >
      <ContentSection id="our-perfumes" title="Our perfumes">
        <p>
          Each of our perfumes starts with one harvest of oud from one place. We name it for that harvest and number the bottle by batch, so
          &ldquo;Smoked Agarwood | 07&rdquo; is the seventh. When a harvest runs out, that number is gone; the next one smells a little different, as it should.
        </p>
        <p><Link href="/our-perfumes">See our perfumes</Link></p>
      </ContentSection>

      {harvests.length > 0 && (
        <ContentSection id="harvests" title="The harvests">
          <p>Every bottle carries its origin, batch and harvest year on the label.</p>
          <Facts
            caption="Harvests behind our perfumes"
            rows={harvests.map((h) => [
              `Batch ${h.batch}`,
              <>
                {[h.region, h.country].filter(Boolean).join(", ")} · harvested {h.harvest_year}
                {h.rested_years ? `, rested ${h.rested_years} ${h.rested_years === 1 ? "year" : "years"}` : ""}
                {h.status === "resting" && <span className="block text-meta">Still resting</span>}
              </>,
            ])}
          />
        </ContentSection>
      )}

      <ContentSection id="designer" title="The designer shelf">
        <p>
          Next to our own, we stock the houses we admire, from Tom Ford and Creed to Kayali and Amouage. Every bottle arrives sealed and is checked before it reaches the
          shelf. <Link href="/authenticity">How we check</Link>.
        </p>
        <p>{s.store.not_affiliated_line}</p>
      </ContentSection>

      <ContentSection id="atelier" title="The atelier">
        <p>
          Our atelier on {s.atelier?.address ?? "Awolowo Road, Ikoyi"} is where orders are packed and where you can smell everything before you buy. Collect an order there,
          drop off a return, or just come in. <Link href="/contact">Opening hours and contact</Link>.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
