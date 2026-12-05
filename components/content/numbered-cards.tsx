import Link from "next/link";
import { cn } from "@/lib/utils";

export type NumberedCard = { title: string; text: string; href?: string; cta?: string; external?: boolean; action?: React.ReactNode };

/** Card button: canvas fill on the first (ink) card, outline on the rest. */
export const cardButton = (first: boolean) =>
  cn("flex h-[52px] w-full items-center justify-center px-8 text-btn-lg", first ? "bg-canvas text-ink hover:bg-panel" : "border border-ink hover:bg-ink hover:text-on-ink");

/** Three numbered cards, the first in ink (Figma Contact 236:908, Newsletter 603:5492, Alert 606:11660). */
export function NumberedCards({ id, title, note, cards }: { id: string; title: string; note?: string; cards: NumberedCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <h2 id={id} className="text-h2">{title}</h2>
        {note && <p className="text-[15px] text-soft">{note}</p>}
      </div>
      <div className={cn("grid gap-4 lg:gap-6", cards.length === 3 ? "lg:grid-cols-3" : cards.length === 2 ? "lg:grid-cols-2" : "lg:max-w-108")}>
        {cards.map((c, i) => (
          <div key={c.title} className={cn("flex flex-col gap-4 p-6 lg:min-h-64 lg:p-8", i === 0 ? "bg-ink text-on-ink" : "bg-panel")}>
            <p className={cn("text-[13px]", i === 0 ? "text-[#e2b38a]" : "text-caramel")}>{String(i + 1).padStart(2, "0")}</p>
            <h3 className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">{c.title}</h3>
            <p className={cn("flex-1 text-[15px] leading-[1.5]", i === 0 ? "text-[#d8d2c8]" : "text-soft")}>{c.text}</p>
            {c.action ??
              (c.href &&
                (c.external ? (
                  <a href={c.href} target="_blank" rel="noreferrer" className={cardButton(i === 0)}>{c.cta}</a>
                ) : (
                  <Link href={c.href} className={cardButton(i === 0)}>{c.cta}</Link>
                )))}
          </div>
        ))}
      </div>
    </section>
  );
}
