import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { cn } from "@/lib/utils";

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

/**
 * Shelf intro (Figma 324:1888 / 329:1947 / 333:2008): peach text half with breadcrumb, eyebrow, title and lede,
 * then facts or buttons; photo on the right (on top on the phone).
 */
export function ShelfHero({ crumb, eyebrow, title, text, photo, children }: {
  crumb: string;
  eyebrow: string;
  title: string;
  text: React.ReactNode;
  photo: StaticImageData;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col-reverse lg:h-[640px] lg:flex-row">
      <div className="flex flex-col bg-peach px-4 pt-4 pb-8 lg:w-1/2 lg:shrink-0 lg:pt-14 lg:pr-[72px] lg:pb-[72px] lg:pl-16">
        <Breadcrumbs items={[{ href: "/shop", label: "Shop" }, { label: crumb }]} className="mb-0 [&_ol]:text-[12px]" />
        <div className="flex flex-col pt-4 lg:mt-auto lg:pt-0">
          <p className={cn(EYEBROW, "text-caramel")}>{eyebrow}</p>
          <h1 className="mt-3.5 text-[34px] leading-[1.05] font-light uppercase lg:mt-5 lg:text-[52px] xl:text-[60px] xl:whitespace-nowrap">{title}</h1>
          <p className="mt-3.5 text-[15px] leading-[1.5] text-soft lg:mt-6 lg:text-[16px]">{text}</p>
          {children && <div className="mt-6 lg:mt-8">{children}</div>}
        </div>
      </div>
      <div className="relative h-[240px] lg:h-auto lg:flex-1">
        <Image src={photo} alt="" fill priority placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </section>
  );
}

/** Three short facts under ink rules (number over a soft label). */
export function ShelfFacts({ facts }: { facts: [string, string][] }) {
  return (
    <dl className="flex">
      {facts.map(([n, label]) => (
        <div key={label} className="flex flex-1 flex-col-reverse gap-1.5 border-t border-ink pt-3.5 pr-4 lg:pt-4">
          <dt className="text-[11px] text-soft lg:text-[12px]">{label}</dt>
          <dd className="text-[20px] font-light tracking-[0.04em] uppercase lg:text-[24px]">{n}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Ink band (Figma 324:2011 / 329:2121 / 333:2134): eyebrow and heading left, text and link right, then ruled columns. */
export function InkBand({ id, eyebrow, title, text, link, children, className }: {
  id: string;
  eyebrow: string;
  title: string;
  text: React.ReactNode;
  link?: { href: string; label: string };
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={cn("bg-ink px-4 py-12 text-on-ink lg:px-16 lg:py-[104px]", className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-16">
        <div className="flex flex-1 flex-col gap-3.5 uppercase lg:gap-5">
          <p className={cn(EYEBROW, "text-[#e2b38a]")}>{eyebrow}</p>
          <h2 id={id} className="text-[24px] leading-[1.05] font-light lg:text-[36px]">{title}</h2>
        </div>
        <div className="flex flex-col gap-4 lg:w-[440px] lg:shrink-0 lg:gap-5">
          <p className="text-[14px] leading-[1.55] text-[#d8d2c8] lg:text-[15px]">{text}</p>
          {link && <Link href={link.href} className={cn(LINK, "self-start text-peach")}>{link.label}</Link>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Numbered steps or checks inside an InkBand: 40 px caramel numeral, caps title, soft line. */
export function InkSteps({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className={cn("mt-8 grid gap-5 lg:mt-14 lg:gap-6", steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
      {steps.map((s, i) => (
        <li key={s.title} className="flex items-baseline gap-4 border-t border-[#4a4540] pt-5 lg:flex-col lg:gap-3 lg:pt-6">
          <span className="w-9 shrink-0 text-[28px] font-light text-[#e2b38a] lg:w-auto lg:text-[40px]">{String(i + 1).padStart(2, "0")}</span>
          <span className="flex flex-col gap-1.5 lg:gap-3">
            <span className="text-[16px] font-light tracking-[0.02em] uppercase lg:text-[18px]">{s.title}</span>
            <span className="text-[14px] leading-[1.5] text-[#d8d2c8]">{s.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
