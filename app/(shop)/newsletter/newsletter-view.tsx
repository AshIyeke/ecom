import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { VisitPanel } from "@/components/content/visit-panel";
import { contactLinks } from "@/lib/contact-links";
import { getSettings } from "@/lib/data/settings";
import { cn } from "@/lib/utils";

export type Card = { title: string; text: string; href: string; cta: string; external?: boolean };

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

      {cards.length > 0 && (
        <section aria-labelledby="cards-title" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="cards-title" className="text-h2">{cardsTitle}</h2>
            {cardsNote && <p className="text-[15px] text-soft">{cardsNote}</p>}
          </div>
          <div className={cn("grid gap-4 lg:gap-6", cards.length === 3 ? "lg:grid-cols-3" : cards.length === 2 ? "lg:grid-cols-2" : "lg:max-w-108")}>
            {cards.map((c, i) => {
              const cls = cn("flex h-[52px] w-full items-center justify-center px-8 text-btn-lg", i === 0 ? "bg-canvas text-ink hover:bg-panel" : "border border-ink hover:bg-ink hover:text-on-ink");
              return (
                <div key={c.title} className={cn("flex flex-col gap-4 p-6 lg:min-h-64 lg:p-8", i === 0 ? "bg-ink text-on-ink" : "bg-panel")}>
                  <p className={cn("text-[13px]", i === 0 ? "text-[#e2b38a]" : "text-caramel")}>{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">{c.title}</h3>
                  <p className={cn("flex-1 text-[15px] leading-[1.5]", i === 0 ? "text-[#d8d2c8]" : "text-soft")}>{c.text}</p>
                  {c.external ? (
                    <a href={c.href} target="_blank" rel="noreferrer" className={cls}>{c.cta}</a>
                  ) : (
                    <Link href={c.href} className={cls}>{c.cta}</Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {children}

      <VisitPanel settings={settings} />
    </>
  );
}

/** "Other ways to hear first" after unsubscribing: WhatsApp and Instagram from Settings → Atelier, then back-in-stock alerts. */
export async function otherWays(): Promise<Card[]> {
  const links = contactLinks(await getSettings());
  return [
    links.whatsapp && { title: "WhatsApp", text: "Message us when you want something. We answer, and we don't send broadcasts.", href: links.whatsapp, cta: "Chat on WhatsApp", external: true },
    links.instagram && { title: "Instagram", text: `New batches go up there first${links.instagramHandle ? `, at ${links.instagramHandle}` : ""}. Follow along without any email.`, href: links.instagram, cta: "Open Instagram", external: true },
    { title: "Back-in-stock alerts", text: "One email when a sold-out bottle you care about is back, and nothing else.", href: "/account/alerts", cta: "Your alerts" },
  ].filter((c): c is Card => !!c);
}

export { BTN_OUTLINE, BTN_SOLID };
