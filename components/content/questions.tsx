import type { ReactNode } from "react";

/** FAQ block for help pages (Figma Authenticity 05 / Delivery 06): heading left, ink-topped accordion right, first answer open. */
export function Questions({ id, title, intro, items }: { id: string; title: string; intro?: ReactNode; items: [string, ReactNode][] }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-8 border-t border-line px-4 py-12 lg:flex-row lg:gap-18 lg:px-12 lg:py-24">
      <div className="flex flex-col gap-4 lg:w-100 lg:shrink-0">
        <h2 id={id} className="text-[26px] leading-[1.05] font-light uppercase lg:text-[32px]">{title}</h2>
        {intro && <p className="text-[15px] leading-[1.5] text-soft [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2">{intro}</p>}
      </div>
      <div className="flex-1 border-t border-ink">
        {items.map(([q, a], i) => (
          <details key={q} open={i === 0} className="group border-b border-line py-5.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[15px] font-medium lg:text-[16px] [&::-webkit-details-marker]:hidden">
              {q}
              <span aria-hidden className="text-[22px] leading-none font-light group-open:hidden">+</span>
              <span aria-hidden className="hidden text-[22px] leading-none font-light group-open:inline">&minus;</span>
            </summary>
            <div className="pt-3 text-[15px] leading-[1.5] text-soft [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2">{a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}

const btn = "flex h-[52px] items-center justify-center px-7 text-btn-lg transition-colors";
/** Large ink and outline buttons used on the editorial help pages. */
export const BTN_SOLID = `${btn} bg-ink text-on-ink hover:bg-[#33332f]`;
export const BTN_OUTLINE = `${btn} border border-ink text-ink hover:bg-ink hover:text-on-ink`;
