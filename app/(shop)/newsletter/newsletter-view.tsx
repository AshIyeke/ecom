import Image, { type StaticImageData } from "next/image";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { VisitPanel } from "@/components/content/visit-panel";
import { NumberedCards, type NumberedCard } from "@/components/content/numbered-cards";
import { contactLinks } from "@/lib/contact-links";
import { getSettings } from "@/lib/data/settings";

export type Card = NumberedCard;

/** Newsletter pages (Figma Subscribed 603:5463 / 603:5624, Unsubscribed 603:5739 / 603:5900): split hero, three cards, optional panel, atelier visit. */
export async function NewsletterView({ title, text, photo, actions, cardsTitle, cardsNote, cards, children }: {
  title: string;
  text: React.ReactNode;
  photo: StaticImageData;
  actions: React.ReactNode;
  cardsTitle: string;
  cardsNote?: string;
  cards: Card[];
  children?: React.ReactNode;
}) {
  const settings = await getSettings();
  return (
    <>
      <section className="flex flex-col-reverse bg-peach lg:min-h-150 lg:flex-row">
        <div className="flex flex-col justify-center gap-5 px-4 py-10 lg:w-1/2 lg:gap-6 lg:px-12 lg:py-18">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Newsletter</p>
          <h1 className="max-w-150 text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">{title}</h1>
          <div className="max-w-150 text-[15px] leading-[1.5] lg:text-[17px]">{text}</div>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">{actions}</div>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
          <Image src={photo} alt="" fill priority placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <NumberedCards id="cards-title" title={cardsTitle} note={cardsNote} cards={cards} />

      {children}

      <VisitPanel settings={settings} />
    </>
  );
}

/** "Other ways to hear first" after unsubscribing: WhatsApp and Instagram from Settings → Atelier, then back-in-stock alerts. */
export async function otherWays(): Promise<Card[]> {
  const links = contactLinks(await getSettings());
  // Two ways to follow along (channels first, then the journal), then alerts: three cards at most.
  const follow = [
    links.whatsapp && { title: "WhatsApp", text: "Message us when you want something. We answer, and we don't send broadcasts.", href: links.whatsapp, cta: "Chat on WhatsApp", external: true },
    links.instagram && { title: "Instagram", text: `New batches go up there first${links.instagramHandle ? `, at ${links.instagramHandle}` : ""}. Follow along without any email.`, href: links.instagram, cta: "Open Instagram", external: true },
    { title: "The journal", text: "Short guides from the atelier: how to layer, what oud is, how to make a scent last in the heat. Read them whenever you like.", href: "/journal", cta: "Read the journal" },
  ].filter(Boolean) as Card[];
  return [...follow.slice(0, 2), { title: "Back-in-stock alerts", text: "One email when a sold-out bottle you care about is back, and nothing else.", href: "/account/alerts", cta: "Your alerts" }];
}

export { BTN_OUTLINE, BTN_SOLID };
