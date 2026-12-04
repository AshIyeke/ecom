import Link from "next/link";
import { cn } from "@/lib/utils";
import { JumpTo } from "./jump-to";

const LEGAL = [
  { key: "privacy", href: "/privacy", label: "Privacy policy" },
  { key: "terms", href: "/terms", label: "Terms of sale" },
  { key: "cookies", href: "/cookies", label: "Cookie policy" },
] as const;

/**
 * Legal pages (Figma Privacy 238:936 / 239:949, Terms 350:11 / 350:437, Cookies 351:39 / 351:369): panel title with
 * the legal tabs, numbered "On this page" rail (a select on the phone), peach short version, numbered sections.
 */
export function ContentPage({
  eyebrow = "Legal",
  title,
  intro,
  current,
  toc,
  updated,
  summary,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: React.ReactNode;
  current: (typeof LEGAL)[number]["key"];
  toc: { id: string; label: string }[];
  updated?: string;
  summary?: React.ReactNode[];
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="flex flex-col gap-3 bg-panel px-4 pt-8 lg:gap-4 lg:px-12 lg:pt-18">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">{eyebrow}</p>
        <h1 className="text-[30px] leading-[1.08] font-light uppercase lg:text-[60px] lg:leading-[1.05]" data-reveal>{title}</h1>
        {intro && <div className="max-w-180 text-[15px] leading-[1.5] lg:text-[17px]">{intro}</div>}
        {updated && <p className="text-[12px] text-soft lg:text-[13px]">Last updated {updated}</p>}
        <nav aria-label="Legal pages" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <ul className="flex gap-6 pt-4 lg:gap-8 lg:pt-6">
            {LEGAL.map((l) => (
              <li key={l.key} className="shrink-0">
                <Link
                  href={l.href}
                  aria-current={l.key === current ? "page" : undefined}
                  className={cn("block pb-3 text-[12px] font-medium tracking-[0.03em] uppercase lg:pb-4", l.key === current ? "border-b-2 border-ink" : "text-soft hover:text-ink")}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <div className="flex gap-24 px-4 pt-6 pb-12 lg:px-12 lg:pt-16 lg:pb-24">
        <nav aria-label="On this page" className="sticky top-28 hidden w-75 shrink-0 self-start lg:block">
          <p className="pb-4 text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">On this page</p>
          <ol>
            {toc.map((t, i) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className={cn("flex gap-3 py-2.5 pl-4 text-[14px] hover:text-ink", i === 0 ? "border-l-2 border-ink" : "border-l border-line text-soft")}>
                  <span className="text-caramel tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {t.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex max-w-220 min-w-0 flex-1 flex-col gap-9 [counter-reset:section] lg:gap-12">
          <JumpTo toc={toc} />
          {summary && summary.length > 0 && (
            <div className="flex flex-col gap-2.5 bg-peach px-4 py-5 lg:px-8 lg:py-7">
              <p className="text-[11px] font-medium tracking-[0.05em] uppercase">The short version</p>
              <ul className="flex flex-col gap-2.5">
                {summary.map((p, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-[1.5] lg:text-[16px]">
                    <span aria-hidden className="mt-2 size-[5px] shrink-0 bg-ink" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {children}
        </div>
      </div>
    </>
  );
}

/** A numbered section: the number comes from a CSS counter, so sections number themselves in order. */
export function ContentSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="flex scroll-mt-28 flex-col gap-2.5 [counter-increment:section] lg:gap-4">
      <h2
        id={`${id}-h`}
        className="flex items-baseline gap-3 border-b border-ink pb-2.5 text-[20px] leading-[1.08] font-light uppercase before:text-[12px] before:font-normal before:text-caramel before:content-[counter(section,decimal-leading-zero)] lg:gap-4 lg:pb-4 lg:text-[28px]"
      >
        {title}
      </h2>
      <div className="legal-prose flex flex-col gap-3 text-[15px] leading-[1.55] lg:text-[16px]">{children}</div>
    </section>
  );
}

/** Two-column facts table (label, value), used for fees and time limits. */
export function Facts({ rows, caption }: { rows: [React.ReactNode, React.ReactNode][]; caption?: string }) {
  return (
    <table className="w-full border-t border-line text-[15px]">
      {caption && <caption className="sr-only">{caption}</caption>}
      <tbody>
        {rows.map(([k, v], i) => (
          <tr key={i} className="border-b border-line align-top">
            <th scope="row" className="py-3 pr-6 text-left font-medium">{k}</th>
            <td className="py-3 text-soft">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export { clock } from "@/lib/format";
