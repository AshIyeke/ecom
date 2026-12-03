import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { clock, ContentPage, ContentSection, Facts } from "@/components/content/content-page";
import { naira } from "@/lib/format";

export const metadata: Metadata = {
  title: "Delivery",
  description: "Same-day delivery across Lagos, next-day, nationwide and worldwide, or collect from the atelier in Ikoyi. Fees, times and cut-offs.",
  alternates: { canonical: "/delivery" },
};

export default async function DeliveryPage() {
  const s = await getSettings();
  const d = s.delivery;
  const m = (id: string) => d.methods.find((x) => x.id === id);
  const sameDay = m("same-day");
  const cutoff = clock(d.same_day_cutoff);
  const fee = (x?: { fee_ngn?: number; fee_from_ngn?: number }) =>
    x?.fee_from_ngn != null ? `From ${naira(x.fee_from_ngn)}` : x?.fee_ngn ? naira(x.fee_ngn) : "Free";

  return (
    <ContentPage
      eyebrow="Help"
      crumb="Delivery"
      title="Delivery"
      intro={<p>Order before {cutoff} and most of Lagos has it the same evening. Every order goes out sealed, with {s.samples.free_per_order} free samples.</p>}
      toc={[
        { id: "options", label: "Options and fees" },
        { id: "same-day", label: "Same-day in Lagos" },
        { id: "pickup", label: "Collect from the atelier" },
        { id: "outside", label: "Outside Lagos" },
        { id: "on-the-day", label: "On the day" },
      ]}
    >
      <ContentSection id="options" title="Options and fees">
        <Facts
          caption="Delivery options and fees"
          rows={d.methods.map((x) => [
            x.name,
            <>
              <span className="font-semibold text-ink tabular-nums">{fee(x)}</span>
              {" · "}
              {x.window ?? x.days ?? x.where}
              {x.zone && <span className="block text-meta">{x.zone}</span>}
            </>,
          ])}
        />
        {d.free_delivery_threshold ? <p>Delivery is free on orders over {naira(d.free_delivery_threshold)}.</p> : null}
        <p>You see the exact fee at checkout before you pay. Prices on the shop already include VAT.</p>
      </ContentSection>

      <ContentSection id="same-day" title="Same-day in Lagos">
        <p>
          Pay before <strong>{cutoff}</strong> (Lagos time) and a rider brings it {sameDay?.window ? `between ${sameDay.window}` : "the same evening"}.
          Orders paid after {cutoff}, or on Sunday, go out the next working day.
        </p>
        <p>Same-day covers {sameDay?.zone ?? "most of Lagos"}. Checkout tells you if your area isn&rsquo;t covered and offers next-day instead.</p>
      </ContentSection>

      <ContentSection id="pickup" title="Collect from the atelier">
        <p>
          Choose atelier pickup at checkout and we email you when it&rsquo;s ready, usually within two hours. Collect from{" "}
          {s.atelier?.address ?? m("pickup")?.where}, Lagos. Bring the order number; the person collecting can be someone else if they have it.
        </p>
        {s.atelier?.hours && (
          <Facts rows={[["Monday to Friday", s.atelier.hours.mon_fri.replace("-", " to ")], ["Saturday", s.atelier.hours.sat.replace("-", " to ")], ["Sunday", s.atelier.hours.sun === "closed" ? "Closed" : s.atelier.hours.sun]]} />
        )}
      </ContentSection>

      <ContentSection id="outside" title="Outside Lagos">
        <p>Nationwide orders go by courier to all 36 states and the FCT and take {m("nationwide")?.days ?? "a few working days"}. You get a tracking link when it leaves.</p>
        <p>
          Worldwide delivery takes {m("worldwide")?.days ?? "one to two weeks"}. Perfume travels as a restricted liquid, so we check each country before we send.
          {m("worldwide")?.duties && <> Import duties are {m("worldwide")!.duties}.</>}
        </p>
      </ContentSection>

      <ContentSection id="on-the-day" title="On the day">
        <ul>
          <li>The rider calls before arriving. We send their first name and number when the order leaves.</li>
          <li>If no one is in, the rider tries to call you, then brings the order back. We contact you to arrange a second delivery.</li>
          <li>Check the seal when it arrives. If anything is broken or leaking, tell us within {s.returns.damage_report_hours} hours with a photo and we put it right.</li>
        </ul>
        <p>
          Follow any order on <Link href="/track">Track an order</Link>, or in <Link href="/account/orders">your account</Link>.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
