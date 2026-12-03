import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { clock, ContentPage } from "@/components/content/content-page";
import { JsonLd } from "@/components/content/json-ld";
import { naira } from "@/lib/format";

export const metadata: Metadata = {
  title: "Help",
  description: "Answers about orders, delivery, payment, returns, samples and authenticity at Oud & Origin.",
  alternates: { canonical: "/help" },
};

type QA = { q: string; a: React.ReactNode; text: string };

export default async function HelpPage() {
  const s = await getSettings();
  const cutoff = clock(s.delivery.same_day_cutoff);
  const sameDay = s.delivery.methods.find((m) => m.id === "same-day");
  const hold = s.payments.bank_transfer_hold_minutes;

  const groups: { id: string; title: string; items: QA[] }[] = [
    {
      id: "orders",
      title: "Orders",
      items: [
        {
          q: "Where is my order?",
          text: "Track it with your order number and email on the Track an order page, or see it in your account. We also email you when it is packed and when it leaves.",
          a: <>Track it with your order number and email on <Link href="/track">Track an order</Link>, or see it in <Link href="/account/orders">your account</Link>. We also email you when it is packed and when it leaves.</>,
        },
        {
          q: "Can I change or cancel my order?",
          text: "You can cancel until we pack it, usually within a few hours. Contact us with your order number and we refund you in full. Once packed it can't be changed, but sealed bottles can come back as a return.",
          a: <>You can cancel until we pack it, usually within a few hours. <Link href="/contact">Contact us</Link> with your order number and we refund you in full. Once packed it can&rsquo;t be changed, but sealed bottles can come back as a <Link href="/returns">return</Link>.</>,
        },
        {
          q: "Do I need an account?",
          text: "No. You can check out as a guest. If you later sign in with the same email, your orders appear in your account.",
          a: <>No. You can check out as a guest. If you later <Link href="/account/sign-in">sign in</Link> with the same email, your orders appear in your account.</>,
        },
      ],
    },
    {
      id: "delivery",
      title: "Delivery",
      items: [
        {
          q: "When will it arrive?",
          text: `In Lagos, pay before ${cutoff} for same-day delivery${sameDay?.window ? ` between ${sameDay.window}` : ""}. Next-day covers the rest of Lagos, and nationwide takes a few working days.`,
          a: <>In Lagos, pay before {cutoff} for same-day delivery{sameDay?.window ? ` between ${sameDay.window}` : ""}. Next-day covers the rest of Lagos, and nationwide takes a few working days. See <Link href="/delivery">Delivery</Link> for every option and fee.</>,
        },
        {
          q: "How much is delivery?",
          text: `Same-day in Lagos is ${naira(sameDay?.fee_ngn ?? 0)}. Every fee is on the Delivery page and shown at checkout before you pay.`,
          a: <>Same-day in Lagos is {naira(sameDay?.fee_ngn ?? 0)}. Every fee is on the <Link href="/delivery">Delivery</Link> page and shown at checkout before you pay.</>,
        },
        {
          q: "Can I collect it myself?",
          text: `Yes. Choose atelier pickup at checkout and collect from ${s.atelier?.address ?? "the atelier"} once we email that it's ready.`,
          a: <>Yes. Choose atelier pickup at checkout and collect from {s.atelier?.address ?? "the atelier"} once we email that it&rsquo;s ready.</>,
        },
      ],
    },
    {
      id: "payment",
      title: "Payment",
      items: [
        {
          q: "How can I pay?",
          text: "By card, bank transfer or USSD. Payments are handled by Paystack; we never see or store your card number.",
          a: <>By card, bank transfer or USSD. Payments are handled by Paystack; we never see or store your card number.</>,
        },
        {
          q: "I paid by transfer. What happens now?",
          text: `Send the exact amount to the account shown within ${hold} minutes. We hold your bottles meanwhile and confirm by email as soon as the money lands, usually within a minute.`,
          a: <>Send the exact amount to the account shown within {hold} minutes. We hold your bottles meanwhile and confirm by email as soon as the money lands, usually within a minute.</>,
        },
        {
          q: "Are prices in naira, and is VAT included?",
          text: `Yes to both. Every price on the shop is in naira and includes ${Math.round(s.vat.rate * 1000) / 10}% VAT, so what you see is what you pay, plus delivery.`,
          a: <>Yes to both. Every price on the shop is in naira and includes {Math.round(s.vat.rate * 1000) / 10}% VAT, so what you see is what you pay, plus delivery.</>,
        },
      ],
    },
    {
      id: "returns",
      title: "Returns",
      items: [
        {
          q: "Can I return a perfume?",
          text: `Sealed, unopened bottles can come back within ${s.returns.window_days} days of delivery. Opened bottles can only come back if they are faulty.`,
          a: <>Sealed, unopened bottles can come back within {s.returns.window_days} days of delivery. Opened bottles can only come back if they are faulty. See <Link href="/returns">Returns</Link>.</>,
        },
        {
          q: "My bottle arrived damaged.",
          text: `Tell us within ${s.returns.damage_report_hours} hours with a photo and we replace or refund it in full.`,
          a: <>Tell us within {s.returns.damage_report_hours} hours with a photo and we replace or refund it in full. Start from <Link href="/account/returns/new">your orders</Link> or <Link href="/contact">contact us</Link>.</>,
        },
      ],
    },
    {
      id: "perfume",
      title: "Perfume and samples",
      items: [
        {
          q: "Are your designer perfumes genuine?",
          text: "Yes. Every designer bottle is sealed and checked by batch code before it goes on the shelf. We are not affiliated with the brands we stock.",
          a: <>Yes. Every designer bottle is sealed and checked by batch code before it goes on the shelf. Read how on <Link href="/authenticity">Authenticity</Link>. {s.store.not_affiliated_line}</>,
        },
        {
          q: "Which free samples do I get?",
          text: `Every order comes with ${s.samples.free_per_order} free ${s.samples.size_ml} ml samples of ${s.samples.from}. You can choose them in your bag.`,
          a: <>Every order comes with {s.samples.free_per_order} free {s.samples.size_ml} ml samples of {s.samples.from}. You can choose them in your bag.</>,
        },
        {
          q: "I don't know what to choose.",
          text: "Take the scent quiz for three suggestions in a minute, or try a discovery set and put its price towards a full bottle.",
          a: <>Take the <Link href="/finder">scent quiz</Link> for three suggestions in a minute, or try a <Link href="/discovery">discovery set</Link> and put its price towards a full bottle.</>,
        },
      ],
    },
  ];

  return (
    <ContentPage
      eyebrow="Help"
      crumb="Help"
      title="How can we help?"
      intro={<p>Quick answers below. Still stuck? <Link href="/contact" className="underline underline-offset-4">Write to us</Link> and someone at the atelier replies within a working day.</p>}
      toc={groups.map((g) => ({ id: g.id, label: g.title }))}
    >
      {groups.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-28">
          <h2 id={`${g.id}-h`} className="text-title">{g.title}</h2>
          <div className="mt-4 border-t border-line">
            {g.items.map((it) => (
              <details key={it.q} className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-body-lg font-medium [&::-webkit-details-marker]:hidden">
                  {it.q}
                  <span aria-hidden className="text-soft transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
                </summary>
                <div className="prose-oo pb-5 text-body-lg text-soft">{it.a}</div>
              </details>
            ))}
          </div>
        </section>
      ))}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: groups.flatMap((g) => g.items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.text } }))),
        }}
      />
    </ContentPage>
  );
}
