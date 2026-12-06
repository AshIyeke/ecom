import Link from "next/link";
import { cn } from "@/lib/utils";

/** Page title row: eyebrow, H1 (light caps, smaller than the shop's), actions on the right. */
export function AdminHeader({ eyebrow, title, actions, children }: { eyebrow?: string; title: string; actions?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="text-eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-title uppercase">{title}</h1>
        {children && <div className="mt-2 text-body text-soft">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

export function Kpi({ label, value, note, href, alert }: { label: string; value: React.ReactNode; note?: React.ReactNode; href?: string; alert?: boolean }) {
  const body = (
    <>
      <p className="text-meta font-normal text-soft">{label}</p>
      <p className={cn("mt-2 text-[28px] leading-tight font-light tabular-nums", alert && "text-berry")}>{value}</p>
      {note && <p className="mt-1 text-meta font-normal text-soft">{note}</p>}
    </>
  );
  const cls = "block border border-line bg-canvas p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:border-soft")}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("relative border border-line bg-canvas", className)}>
      {title && (
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
          <h2 className="text-eyebrow !text-ink">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Plain data table: hairline rows, meta-size header. Scrolls sideways on phones. */
export function Table({ head, children, empty }: { head: React.ReactNode[]; children: React.ReactNode; empty?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="relative overflow-x-auto border border-line bg-canvas">
      <table className={cn("w-full border-collapse text-left text-body", hasRows && "min-w-[640px]")}>
        <thead>
          <tr className="border-b border-line">
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 text-meta font-normal whitespace-nowrap text-soft">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-line [&>tr:last-child]:border-0 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top">
          {hasRows ? children : (
            <tr><td colSpan={head.length} className="py-10 text-center text-soft">{empty ?? "Nothing here."}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Pill({ tone = "neutral", children }: { tone?: "neutral" | "ink" | "good" | "warn" | "bad"; children: React.ReactNode }) {
  const cls = {
    neutral: "bg-panel text-soft",
    ink: "bg-ink text-on-ink",
    good: "bg-sage-bg text-sage",
    warn: "bg-peach text-ink",
    bad: "bg-berry text-on-ink",
  }[tone];
  return <span className={cn("inline-flex h-6 items-center px-2 text-meta whitespace-nowrap", cls)}>{children}</span>;
}

/** Sideways tabs as links (the URL holds the state). */
export function Tabs({ items, active }: { items: { key: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <nav aria-label="Filter" className="-mx-4 mb-6 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {items.map((t) => (
          <li key={t.key}>
            <Link
              href={t.href}
              aria-current={t.key === active ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3 text-body",
                t.key === active ? "border-ink text-ink" : "border-transparent text-soft hover:text-ink",
              )}
            >
              {t.label}
              {t.count != null && <span className="text-meta font-normal tabular-nums">{t.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border border-dashed border-line px-5 py-10 text-center text-body text-soft">{children}</p>;
}
