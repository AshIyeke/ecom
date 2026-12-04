import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { ContentPage, ContentSection } from "@/components/content/content-page";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { contactLinks } from "@/lib/contact-links";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal information Oud & Origin keeps, why, who we share it with, and your rights under Nigerian data protection law.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const s = await getSettings();
  const links = contactLinks(s);
  return (
    <ContentPage
      eyebrow="Legal"
      current="privacy"
      summary={["We use your details to take, deliver and look after your orders.", "We never sell your details.", "You can ask to see, change or delete them at any time."]}
      title="Privacy policy"
      updated="3 December 2026"
      intro={<p>We keep what we need to sell you perfume and look after your orders, and nothing more. This page explains what, why, and what you can ask us to do with it.</p>}
      toc={[
        { id: "who", label: "Who we are" },
        { id: "what", label: "What we keep" },
        { id: "why", label: "Why we use it" },
        { id: "share", label: "Who we share it with" },
        { id: "keep", label: "How long we keep it" },
        { id: "rights", label: "Your rights" },
        { id: "cookies", label: "Cookies" },
        { id: "contact", label: "Contact us about your data" },
      ]}
    >
      <ContentSection id="who" title="Who we are">
        <p>
          Oud &amp; Origin, {s.atelier?.address ?? "Awolowo Road, Ikoyi"}, Lagos, controls the personal information described here. We follow the Nigeria Data Protection
          Act 2023. Questions about your information go to us through the <Link href="/contact">contact page</Link>.
        </p>
      </ContentSection>

      <ContentSection id="what" title="What we keep">
        <ul>
          <li><strong>Who you are</strong>: your name, email and phone number.</li>
          <li><strong>Where to deliver</strong>: the addresses you give us, with landmarks.</li>
          <li><strong>What you buy</strong>: your orders, returns, and any photos you send with a return.</li>
          <li><strong>Payment</strong>: whether and how you paid. Card details go straight to Paystack; we never see or store them.</li>
          <li><strong>What you tell us</strong>: messages, reviews, saved perfumes, stock alerts and scent quiz answers.</li>
          <li><strong>Your choices</strong>: which messages you agreed to and when, and your cookie choices.</li>
        </ul>
      </ContentSection>

      <ContentSection id="why" title="Why we use it">
        <ul>
          <li>To take, deliver and support your orders, including returns and refunds. We need this to sell to you.</li>
          <li>To send you order updates, sign-in codes and replies to your messages.</li>
          <li>To send news and offers, only if you said yes. Every such email has a link to stop them.</li>
          <li>To keep records the law asks us to keep, such as invoices for tax.</li>
          <li>To prevent fraud and keep the shop secure.</li>
        </ul>
      </ContentSection>

      <ContentSection id="share" title="Who we share it with">
        <p>We never sell your information. We share only what each service needs to do its job for us:</p>
        <ul>
          <li>Paystack, to take payments and refunds.</li>
          <li>Riders and couriers, who get your name, phone and delivery address.</li>
          <li>Supabase and Vercel, who host the shop and its database.</li>
          <li>Resend, who sends our emails.</li>
        </ul>
        <p>Some of these services store information outside Nigeria. We use them only where they protect it to the standard Nigerian law requires.</p>
      </ContentSection>

      <ContentSection id="keep" title="How long we keep it">
        <p>
          We keep your account until you delete it. Order and payment records are kept for as long as tax and accounting law requires, even after an account is deleted,
          but they are no longer linked to you. Return photos are kept privately with the return; only our staff can see them.
        </p>
      </ContentSection>

      <ContentSection id="rights" title="Your rights">
        <p>You can ask us to show you the information we hold about you, correct it, delete it, or stop using it for marketing. You can:</p>
        <ul>
          <li>change your details and message choices in <Link href="/account/details">your account</Link>;</li>
          <li>delete your account there, at any time;</li>
          <li>write to us through the <Link href="/contact">contact page</Link> for anything else. We reply within a month.</li>
        </ul>
        <p>If you are unhappy with how we handle your information, you can complain to the Nigeria Data Protection Commission.</p>
      </ContentSection>

      <ContentSection id="cookies" title="Cookies">
        <p>Our cookie policy lists every cookie we use and lets you change your choice at any time.</p>
        <p><Link href="/cookies" className="text-[12px] font-medium tracking-[0.03em] uppercase">Read the cookie policy</Link></p>
      </ContentSection>

      <ContentSection id="contact" title="Contact us about your data">
        <p>Message us and a person replies. Tell us what you want to see, change or delete.</p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Link href="/contact" className={BTN_SOLID}>Ask about your data</Link>
          {links.whatsapp && <a href={links.whatsapp} target="_blank" rel="noreferrer" className={BTN_OUTLINE}>Chat on WhatsApp</a>}
        </div>
      </ContentSection>
    </ContentPage>
  );
}
