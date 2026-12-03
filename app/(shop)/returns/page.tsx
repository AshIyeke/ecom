import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { ContentPage, ContentSection, Facts } from "@/components/content/content-page";
import { naira } from "@/lib/format";

export const metadata: Metadata = {
  title: "Returns",
  description: "How to return a perfume to Oud & Origin: which bottles can come back, how long you have, and how refunds work.",
  alternates: { canonical: "/returns" },
};

export default async function ReturnsPolicy() {
  const r = (await getSettings()).returns;
  const pickup = r.methods.find((x) => x.id === "rider_pickup");
  return (
    <ContentPage
      eyebrow="Help"
      crumb="Returns"
      title="Returns"
      intro={<p>Changed your mind about a sealed bottle? You have {r.window_days} days from delivery to send it back.</p>}
      toc={[
        { id: "what", label: "What can come back" },
        { id: "how", label: "How to return" },
        { id: "refunds", label: "Refunds" },
        { id: "damaged", label: "Damaged or wrong" },
      ]}
    >
      <ContentSection id="what" title="What can come back">
        <p>A bottle can come back if it is <strong>sealed and unopened</strong>, in its box with the cellophane on, within {r.window_days} days of delivery.</p>
        <p>Once a bottle is opened we can&rsquo;t sell it again, so we can&rsquo;t take it back unless it is faulty. Samples, decants and gift wrap can&rsquo;t be returned.</p>
        <p>Not sure about a scent? Try it first: every order comes with free samples, and the discovery sets let you wear several before you choose.</p>
      </ContentSection>

      <ContentSection id="how" title="How to return">
        <ol>
          <li>Start the return from <Link href="/account/returns/new">your orders</Link>. Choose the bottles and tell us why. Ordered as a guest? Sign in with the same email and the order is there.</li>
          <li>We reply within a working day. Once approved, you have {r.drop_off_days} days to send it back.</li>
          <li>Bring it to the atelier for free, or have a rider collect it in Lagos{pickup ? ` for ${pickup.fee_ngn ? naira(pickup.fee_ngn) : "free"}` : ""}.</li>
          <li>We check the seal when it arrives and email you.</li>
        </ol>
      </ContentSection>

      <ContentSection id="refunds" title="Refunds">
        <Facts
          caption="Refund details"
          rows={[
            ["Where it goes", "Back to the card or account you paid with, or as store credit if you prefer."],
            ["How long", `Within ${r.refund_working_days} working days of the bottle reaching us. Your bank may take a little longer.`],
            ["Delivery fee", r.delivery_fee_refunded ? "Refunded with the bottle." : "Not refunded, unless the bottle was faulty or wrong."],
          ]}
        />
      </ContentSection>

      <ContentSection id="damaged" title="Damaged or wrong">
        <p>
          If a bottle arrives broken or leaking, or it isn&rsquo;t what you ordered, tell us within {r.damage_report_hours} hours of delivery with a photo.
          We replace it or refund it in full, delivery included, and you don&rsquo;t need to send anything back first.
        </p>
        <p><Link href="/contact">Contact us</Link> or start a return from your order and choose &ldquo;It arrived damaged&rdquo;.</p>
      </ContentSection>
    </ContentPage>
  );
}
