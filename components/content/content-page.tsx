import { Breadcrumbs } from "@/components/ui/breadcrumbs";

/** Help and policy pages: one H1, an optional "on this page" list, then numbered-free sections. */
export function ContentPage({
  eyebrow,
  title,
  intro,
  crumb,
  toc,
  updated,
  aside,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: React.ReactNode;
  crumb: string;
  toc?: { id: string; label: string }[];
  updated?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-edge pb-section mx-auto max-w-6xl pt-8">
      <Breadcrumbs items={[{ label: crumb }]} />
      <header className="mt-8 max-w-3xl">
        {eyebrow && <p className="text-eyebrow">{eyebrow}</p>}
        <h1 className="text-h2 mt-3">{title}</h1>
        {intro && <div className="text-body-lg mt-4 text-soft">{intro}</div>}
        {updated && <p className="mt-4 text-meta text-soft">Last updated {updated}</p>}
      </header>
      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <div className="hidden lg:block">
          {toc && toc.length > 1 && (
            <nav aria-label="On this page" className="sticky top-28">
              <p className="text-eyebrow">On this page</p>
              <ul className="mt-4 flex flex-col gap-2 text-body">
                {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="text-soft underline-offset-4 hover:text-ink hover:underline">{t.label}</a></li>)}
              </ul>
            </nav>
          )}
          {aside}
        </div>
        <div className="flex min-w-0 max-w-3xl flex-col gap-12">{children}</div>
      </div>
    </div>
  );
}

export function ContentSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28">
      <h2 id={`${id}-h`} className="text-title">{title}</h2>
      <div className="prose-oo mt-4 flex flex-col gap-4 text-body-lg">{children}</div>
    </section>
  );
}

/** Two-column facts table (label, value), used for fees and time limits. */
export function Facts({ rows, caption }: { rows: [React.ReactNode, React.ReactNode][]; caption?: string }) {
  return (
    <table className="w-full border-t border-line text-body">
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

/** "14:00" → "2 pm" */
export function clock(hhmm: string | undefined): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${suffix}`;
}
