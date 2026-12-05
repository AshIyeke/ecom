import type { Metadata } from "next";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { FAMILY_PHOTOS } from "@/lib/family-photos";
import { NEWSLETTER_TOPICS, topicsOn } from "@/lib/newsletter-topics";
import { BTN_OUTLINE, BTN_SOLID, NewsletterView } from "../newsletter-view";
import { TopicChoices } from "../topic-choices";

const TOPIC_CARDS = NEWSLETTER_TOPICS.map(({ label, text, href, cta }) => ({ title: label, text, href, cta }));

export const metadata: Metadata = { title: "You're on the list", robots: { index: false } };

/** Newsletter · Subscribed (Figma 603:5463 / 603:5624). `t` is the subscriber token from the confirm link; with it the page shows "Your choices". */
export default async function SubscribedPage({ searchParams }: { searchParams: Promise<{ invalid?: string; t?: string }> }) {
  const { invalid, t = "" } = await searchParams;
  const sub = /^[a-f0-9]{32}$/.test(t)
    ? (await supabaseAdmin.from("newsletter_subscribers").select("status, topics").eq("token", t).maybeSingle()).data
    : null;
  const active = sub?.status === "subscribed";

  if (invalid) {
    return (
      <NewsletterView
        title="That link has expired"
        text="Sign up again at the bottom of any page and we'll send a fresh link. It's one email a month, and every email has a one-tap unsubscribe."
        photo={FAMILY_PHOTOS["oud-smoky"]}
        actions={<><Link href="#newsletter" className={BTN_SOLID}>Sign up again</Link><Link href="/our-perfumes" className={BTN_OUTLINE}>Shop our perfumes</Link></>}
        cardsTitle="What lands in your inbox"
        cards={TOPIC_CARDS}
      />
    );
  }

  return (
    <NewsletterView
      title="You’re on the list"
      text="About once a month: new batches before they reach the shelf, evenings at the atelier, and quiet offers. Every email has a one-tap unsubscribe."
      photo={FAMILY_PHOTOS["oud-smoky"]}
      actions={<><Link href="/our-perfumes" className={BTN_SOLID}>Shop new batches</Link><Link href="/finder" className={BTN_OUTLINE}>Take the scent quiz</Link></>}
      cardsTitle="What lands in your inbox"
      cardsNote="Batches are numbered and sell out, so subscribers hear first."
      cards={TOPIC_CARDS}
    >
      {active && (
        <section aria-labelledby="choices-title" className="flex flex-col gap-8 border-t border-line px-4 py-12 lg:flex-row lg:gap-24 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-4 lg:w-105 lg:shrink-0">
            <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Your choices</p>
            <h2 id="choices-title" className="text-h2">Choose what you hear about</h2>
            <p className="text-[15px] leading-[1.5] text-soft">Change these any time from the link at the bottom of our emails.</p>
          </div>
          <div className="min-w-0 flex-1">
            <TopicChoices token={t} topics={NEWSLETTER_TOPICS.map(({ id, label, text }) => ({ id, label, text }))} on={topicsOn(sub?.topics)} />
          </div>
        </section>
      )}
    </NewsletterView>
  );
}
