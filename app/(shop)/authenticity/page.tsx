import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { ContentPage, ContentSection } from "@/components/content/content-page";

export const metadata: Metadata = {
  title: "Authenticity",
  description: "Every designer bottle at Oud & Origin is sealed and checked by batch code. How we source, how we check, and what to do if you are unsure.",
  alternates: { canonical: "/authenticity" },
};

export default async function Authenticity() {
  const s = await getSettings();
  return (
    <ContentPage
      eyebrow="Help"
      crumb="Authenticity"
      title="Genuine, sealed, checked"
      intro={<p>Fakes are common in Lagos. Here is how we make sure every bottle we sell is the real thing.</p>}
      toc={[
        { id: "source", label: "Where bottles come from" },
        { id: "check", label: "How we check" },
        { id: "you", label: "Checking it yourself" },
        { id: "doubt", label: "If you are unsure" },
      ]}
    >
      <ContentSection id="source" title="Where bottles come from">
        <p>We buy designer perfume only through suppliers who buy from the brands&rsquo; authorised distribution, and we keep the paperwork for every delivery.</p>
        <p>{s.store.not_affiliated_line} We buy their bottles the way any shop does, and sell them unopened.</p>
      </ContentSection>

      <ContentSection id="check" title="How we check">
        <ul>
          <li>Every delivery is counted in at the atelier against its invoice.</li>
          <li>We check the batch code on the box against the code on the bottle, and that the cellophane is intact.</li>
          <li>Each bottle&rsquo;s delivery is recorded, so we can trace any bottle you buy back to where it came from.</li>
          <li>Anything that doesn&rsquo;t match goes back to the supplier. It never reaches the shelf.</li>
        </ul>
      </ContentSection>

      <ContentSection id="you" title="Checking it yourself">
        <p>Your bottle arrives sealed. Before you open it, check that the batch code printed on the bottom of the box matches the code on the bottle.</p>
        <p>Our own perfumes are labelled with their harvest and batch number, which you can read about on the product page.</p>
      </ContentSection>

      <ContentSection id="doubt" title="If you are unsure">
        <p>
          Tell us. Start a return from <Link href="/account/returns/new">your order</Link> and choose &ldquo;I&rsquo;m worried it isn&rsquo;t genuine&rdquo;, or{" "}
          <Link href="/contact">write to us</Link>. We look into every report, and if we can&rsquo;t show the bottle is genuine, we refund it in full, opened or not.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
