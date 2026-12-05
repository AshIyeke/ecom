import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import leather from "@/public/images/leather.jpg";
import { getSettings } from "@/lib/data/settings";
import { FOOTER_COLUMNS } from "./nav-items";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";

const CREDITS =
  "Not affiliated with the brands shown. Brand photos from brand websites; house bottle photo by Akhilesh Sharma on Unsplash. Scent family photos from Wikimedia Commons: Emilie40, Fumikas Sagisavas, Stephan Alexander Peter (CC0); Sillerkiil (CC BY-SA 4.0). Leather texture from The New York Public Library (public domain).";

const LEGAL = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
];

/** Figma: Storefront · 10 Footer (desktop 182:424, phone 183:537). Leather photo under a 55% ink veil. */
export async function Footer() {
  const settings = await getSettings().catch(() => null);
  const year = new Date().getFullYear();
  const address = settings?.atelier?.address ?? "Awolowo Road, Ikoyi";

  return (
    <footer className="relative isolate overflow-hidden text-on-ink">
      <Image src={leather} alt="" fill sizes="100vw" placeholder="blur" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-ink/55" />

      <div className="flex flex-col gap-7 px-4 pt-12 pb-8 lg:gap-14 lg:px-12 lg:pt-[88px] lg:pb-10">
        {/* Newsletter (#newsletter: "Subscribe again" on /newsletter/unsubscribed jumps here) */}
        <div id="newsletter" className="flex scroll-mt-24 flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-3">
            <h2 className="text-h2">Get first pick of new batches</h2>
            <p className="hidden text-body text-on-ink-soft lg:block">One email a month. Batches sell out, so subscribers hear first.</p>
          </div>
          <NewsletterForm />
        </div>

        {/* Desktop columns */}
        <div className="hidden gap-12 border-t border-soft pt-12 lg:flex">
          <div className="flex flex-1 flex-col gap-4">
            <Logo onInk size={[21.667, 21.667]} />
            <p className="text-body text-on-ink-soft">Perfume and body mist, chosen in Lagos. Our atelier is on {address}.</p>
            <p className="text-meta text-on-ink-soft">Pay by card, bank transfer or USSD.</p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-1 flex-col gap-3">
              <h2 className="text-eyebrow text-on-ink">{col.title}</h2>
              <ul className="flex flex-col gap-3 text-body">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="link-quiet">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Phone: columns fold away */}
        <div className="flex flex-col lg:hidden">
          {FOOTER_COLUMNS.map((col) => (
            <details key={col.title} className="group border-t border-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[14px] leading-[1.35] font-medium tracking-[0.06em] uppercase [&::-webkit-details-marker]:hidden">
                {col.title}
                <Plus aria-hidden className="size-[18px] stroke-[1.5] transition-transform group-open:rotate-45" />
              </summary>
              <ul className="flex flex-col gap-3 pb-5 text-body">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="link-quiet">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        <div className="flex flex-col text-meta text-on-ink-soft lg:hidden">
          <p>
            {LEGAL.map((l, i) => (
              <span key={l.href}>
                {i > 0 && <span aria-hidden>{"  ·  "}</span>}
                <Link href={l.href} className="link-quiet">{l.label}</Link>
              </span>
            ))}
          </p>
          <p>Pay by card, bank transfer or USSD.</p>
        </div>
        <Logo onInk size={[18.333, 18.333]} className="lg:hidden" />

        {/* Legal */}
        <div className="flex flex-col gap-6 text-meta text-on-ink-soft lg:flex-row lg:items-start">
          <p className="lg:shrink-0">© {year} Oud &amp; Origin, a Beacon concept project<span className="lg:hidden">.</span></p>
          <p className="lg:flex-1">{CREDITS}</p>
          <ul className="hidden gap-6 lg:flex">
            {LEGAL.map((l) => (
              <li key={l.href}><Link href={l.href} className="link-quiet">{l.label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
