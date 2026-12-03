import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { FOOTER_COLUMNS } from "./nav-items";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";

export async function Footer() {
  const settings = await getSettings().catch(() => null);
  const year = new Date().getFullYear();
  return (
    <footer className="bg-ink text-on-ink">
      <div className="px-edge py-section grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:gap-16">
        <div className="max-w-sm">
          <Logo onInk />
          <p className="mt-6 text-body text-on-ink-soft">
            Letters from the house: new harvests, restocks and quiet sales{settings?.newsletter?.frequency ? `, ${settings.newsletter.frequency.toLowerCase()}` : ""}.
          </p>
          <NewsletterForm />
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title}>
            <h2 className="text-eyebrow text-on-ink-soft">{col.title}</h2>
            <ul className="mt-5 flex flex-col gap-3 text-body">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="link-quiet">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="px-edge flex flex-col gap-4 border-t border-white/10 py-6 text-meta font-normal text-on-ink-soft lg:flex-row lg:items-center lg:justify-between">
        <p>
          Pay by card, bank transfer or USSD. Prices in naira and include VAT.
          {settings?.store?.not_affiliated_line ? ` ${settings.store.not_affiliated_line}` : ""}
        </p>
        <div className="flex gap-6">
          <Link href="/privacy" className="link-quiet">Privacy</Link>
          <Link href="/terms" className="link-quiet">Terms</Link>
          <Link href="/cookies" className="link-quiet">Cookies</Link>
          <span>© {year} Oud &amp; Origin</span>
        </div>
      </div>
    </footer>
  );
}
