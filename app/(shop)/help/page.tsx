import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { JsonLd } from "@/components/content/json-ld";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { clock, naira } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Help",
  description: "Answers about orders, delivery, payment, returns, samples and authenticity at Oud & Origin.",
  alternates: { canonical: "/help" },
};

type QA = { q: string; a: React.ReactNode; text: string };

/** Help / FAQ (Figma 234:880 / 235:893): peach hero with search and topic chips, topic rail, grouped answers, talk to us. */
export default async function HelpPage({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string }> }) {
  const { q: rawQ, topic } = await searchParams;
  const s = await getSettings();
  const cutoff = clock(s.delivery.same_day_cutoff);
  const sameDay = s.delivery.methods.find((m) => m.id === "same-day");
  const hold = s.payments.bank_transfer_hold_minutes;

  const groups: { id: string; title: string; items: QA[] }[] = [
    {
      id: "orders",
      title: "Orders and payment",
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
        {
          q: "Can I add gift wrap and a message?",
          text: `Yes. Add gift wrap for ${naira(s.gifting.gift_wrap_ngn)} in your bag and type your message there, up to ${s.gifting.message_max_chars} characters. You can hide the prices too.`,
          a: <>Yes. Add gift wrap for {naira(s.gifting.gift_wrap_ngn)} in your <Link href="/bag">bag</Link> and type your message there, up to {s.gifting.message_max_chars} characters. You can hide the prices too.</>,
        },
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
      title: "Perfumes and authenticity",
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
        {
          q: "What does the batch number on the label mean?",
          text: "Our own perfumes are made in small harvest batches. The number after the name is the batch, and the code under the harvest stamp tells you which harvest your bottle came from.",
          a: <>Our own perfumes are made in small harvest batches. The number after the name is the batch, and the code under the harvest stamp tells you which harvest your bottle came from. <Link href="/authenticity#check-a-batch">Check a batch</Link>.</>,
        },
      ],
    },
    {
      id: "account",
      title: "Your account",
      items: [
        {
          q: "How do I sign in?",
          text: "With a one-time code sent to your email. There is no password to remember.",
          a: <>With a one-time code sent to your email. There is no password to remember. <Link href="/account/sign-in">Sign in</Link>.</>,
        },
        {
          q: "Can I save perfumes for later?",
          text: "Yes. Tap the heart on any perfume to add it to your wishlist, and turn on an alert to hear when a sold-out bottle is back.",
          a: <>Yes. Tap the heart on any perfume to add it to your <Link href="/account/wishlist">wishlist</Link>, and turn on an alert to hear when a sold-out bottle is back.</>,
        },
      ],
    },
  ];

  const q = rawQ?.trim().slice(0, 60) ?? "";
  const needle = q.toLowerCase();
  const shown = groups
    .filter((g) => !topic || g.id === topic)
    .map((g) => ({ ...g, items: needle ? g.items.filter((it) => `${it.q} ${it.text}`.toLowerCase().includes(needle)) : g.items }))
    .filter((g) => g.items.length > 0);
  const total = shown.reduce((n, g) => n + g.items.length, 0);
  const chip = (active: boolean) =>
    cn("flex items-center gap-2 border border-ink px-4 py-3 text-[12px] font-medium tracking-[0.03em] uppercase transition-colors", active ? "bg-ink text-on-ink" : "hover:bg-ink hover:text-on-ink");

  return (
    <>
      <section className="flex flex-col gap-5 bg-peach px-4 pt-10 pb-10 lg:gap-6 lg:px-12 lg:pt-22 lg:pb-18">
        <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Help</p>
        <h1 className="max-w-215 text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]" data-reveal>Questions about ordering from us</h1>
        <p className="text-[15px] leading-[1.5] lg:text-[17px]">Orders, delivery across Nigeria and abroad, returns and how we check every bottle.</p>
        <form action="/help" role="search" className="flex w-full flex-col pt-2 sm:flex-row lg:max-w-186">
          <label htmlFor="help-q" className="sr-only">Search answers</label>
          <input id="help-q" name="q" type="search" defaultValue={q} placeholder="Search, for example “same-day” or “refund”" className="h-[52px] w-full min-w-0 border border-ink bg-canvas px-5 text-[15px] placeholder:text-soft sm:flex-1" />
          <button type="submit" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Search answers</button>
        </form>
        <nav aria-label="Filter by topic" className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {groups.map((g) => (
            <Link key={g.id} href={topic === g.id ? "/help" : `/help?topic=${g.id}`} aria-current={topic === g.id ? "true" : undefined} className={cn(chip(topic === g.id), "shrink-0")}>
              {g.title}
              <span className={topic === g.id ? "font-normal text-[#e2b38a]" : "font-normal text-caramel"}>{g.items.length}</span>
            </Link>
          ))}
        </nav>
      </section>

      <section aria-label="Answers" className="flex gap-24 px-4 py-12 lg:px-12 lg:py-24">
        <nav aria-label="Topics" className="sticky top-28 hidden w-75 shrink-0 self-start lg:block">
          <p className="pb-4 text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Topics</p>
          {groups.map((g) => {
            const on = shown.some((x) => x.id === g.id);
            return (
              <a key={g.id} href={on ? `#${g.id}` : `/help#${g.id}`} className={cn("block py-3 pl-4 text-[15px]", on && shown[0]?.id === g.id ? "border-l-2 border-ink font-medium" : "border-l border-line text-soft hover:text-ink")}>
                {g.title}
              </a>
            );
          })}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-12 lg:gap-18">
          {(q || topic) && (
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[15px] text-soft" aria-live="polite">
              {total === 0 ? <>Nothing matches &ldquo;{q}&rdquo;. Try another word, or <Link href="/contact" className="text-ink underline underline-offset-2">message us</Link>.</> : <>{total} {total === 1 ? "answer" : "answers"}{q ? <> for &ldquo;{q}&rdquo;</> : null}</>}
              <Link href="/help" className="text-[12px] font-medium tracking-[0.04em] text-ink uppercase underline underline-offset-2">Show all</Link>
            </p>
          )}
          {shown.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-28">
              <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-5">
                <h2 id={`${g.id}-h`} className="text-[24px] font-light uppercase lg:text-[28px]">{g.title}</h2>
                <p className="shrink-0 text-[13px] text-soft">{g.items.length} {g.items.length === 1 ? "question" : "questions"}</p>
              </div>
              {g.items.map((it, i) => (
                <details key={it.q} open={i === 0 || !!q} className="group border-b border-line py-5.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[15px] font-medium lg:text-[16px] [&::-webkit-details-marker]:hidden">
                    {it.q}
                    <span aria-hidden className="text-[22px] leading-none font-light group-open:hidden">+</span>
                    <span aria-hidden className="hidden text-[22px] leading-none font-light group-open:inline">&minus;</span>
                  </summary>
                  <div className="max-w-180 pt-3 text-[15px] leading-[1.5] text-soft [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2">{it.a}</div>
                </details>
              ))}
            </section>
          ))}
        </div>
      </section>

      <section aria-labelledby="talk" className="flex flex-col bg-panel lg:flex-row">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-140 lg:w-1/2">
          <Image src="/images/about/attar.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center gap-5 px-4 py-12 lg:w-1/2 lg:py-18 lg:pr-12 lg:pl-20">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Talk to us</p>
          <h2 id="talk" className="text-h2">Still have a question?</h2>
          <p className="text-[15px] leading-[1.5] text-soft lg:text-[16px]">Message us about an order, a gift or a scent you are trying to find, and a person replies.</p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link href="/contact" className={BTN_SOLID}>Message us</Link>
            <Link href="/track" className={BTN_OUTLINE}>Track an order</Link>
          </div>
          <p className="flex gap-4 border-t border-line pt-5">
            <span className="text-[13px] font-medium tracking-[0.03em] uppercase">Atelier</span>
            <span className="text-[15px] text-soft">{s.atelier?.address ?? "Awolowo Road, Ikoyi"}, {s.store.city}</span>
          </p>
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: groups.flatMap((g) => g.items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.text } }))),
        }}
      />
    </>
  );
}
