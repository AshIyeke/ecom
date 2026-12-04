import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { ContentPage, ContentSection } from "@/components/content/content-page";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { contactLinks } from "@/lib/contact-links";

export const metadata: Metadata = {
  title: "Terms of sale",
  description: "The terms that apply when you buy from Oud & Origin: prices, payment, delivery, cancellations, returns and authenticity.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const s = await getSettings();
  const vat = Math.round(s.vat.rate * 1000) / 10;
  const links = contactLinks(s);
  return (
    <ContentPage
      eyebrow="Legal"
      current="terms"
      summary={["Prices are in naira and include VAT. Delivery is shown before you pay.", `Sealed bottles can come back within ${s.returns.window_days} days. Opened perfume cannot, unless it is faulty.`, "Every designer bottle is checked and genuine."]}
      title="Terms of sale"
      updated="3 December 2026"
      intro={<p>These terms apply when you buy from Oud &amp; Origin, {s.atelier?.address ?? "Awolowo Road, Ikoyi"}, Lagos. They don&rsquo;t affect your rights under Nigerian consumer law.</p>}
      toc={[
        { id: "prices", label: "Prices" },
        { id: "order", label: "Your order" },
        { id: "payment", label: "Payment" },
        { id: "delivery", label: "Delivery" },
        { id: "cancel", label: "Cancelling" },
        { id: "returns", label: "Returns" },
        { id: "codes", label: "Codes and credit" },
        { id: "law", label: "If something goes wrong" },
      ]}
    >
      <ContentSection id="prices" title="Prices">
        <p>Prices are in naira and include {vat}% VAT. Delivery is added at checkout, where you see the full amount before you pay. If we show a wrong price by mistake, we tell you before we send anything and you can cancel for a full refund.</p>
      </ContentSection>

      <ContentSection id="order" title="Your order">
        <p>When you pay, we email a confirmation. That is when our contract with you starts. If a bottle turns out to be unavailable, we tell you straight away and refund it in full.</p>
      </ContentSection>

      <ContentSection id="payment" title="Payment">
        <p>
          We take card, bank transfer and USSD through Paystack. If you pay by transfer, we hold your bottles for {s.payments.bank_transfer_hold_minutes} minutes; an order not
          paid in that time is cancelled and the bottles go back on the shelf.
        </p>
      </ContentSection>

      <ContentSection id="delivery" title="Delivery">
        <p>Delivery options, fees and times are on our <Link href="/delivery">delivery page</Link>. Times are estimates; we tell you if anything changes. The bottles are yours once delivered or collected.</p>
      </ContentSection>

      <ContentSection id="cancel" title="Cancelling">
        <p>You can cancel any order until we pack it, for a full refund. After that, sealed bottles can come back under our returns policy.</p>
      </ContentSection>

      <ContentSection id="returns" title="Returns">
        <p>
          Sealed, unopened bottles can be returned within {s.returns.window_days} days of delivery. Faulty, damaged or wrong items must be reported within{" "}
          {s.returns.damage_report_hours} hours of delivery. Full details are on our <Link href="/returns">returns page</Link>.
        </p>
      </ContentSection>

      <ContentSection id="codes" title="Codes and credit">
        <p>One discount code per order. Codes have the dates and limits shown when they are given out, can&rsquo;t be exchanged for cash, and come off the goods, not delivery, unless they say so. Store credit is used like a code and expires when its email says.</p>
      </ContentSection>

      <ContentSection id="law" title="If something goes wrong">
        <p>
          Every designer bottle we sell is genuine (see <Link href="/authenticity">Authenticity</Link>). {s.store.not_affiliated_line} These terms are governed by the laws of
          Nigeria, and the courts of Lagos State can hear any dispute. Talk to us first; most things are solved quickly.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Link href="/contact" className={BTN_SOLID}>Ask about an order</Link>
          {links.whatsapp && <a href={links.whatsapp} target="_blank" rel="noreferrer" className={BTN_OUTLINE}>Chat on WhatsApp</a>}
        </div>
      </ContentSection>
    </ContentPage>
  );
}
