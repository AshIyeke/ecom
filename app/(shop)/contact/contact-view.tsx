import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { contactLinks } from "@/lib/contact-links";
import { clock } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ContactForm, SentPanel } from "./contact-form";

const hours = (v: string) => (v.toLowerCase() === "closed" ? "Closed" : /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/.test(v) ? v.split("-").map((t) => clock(t.trim())).join(" to ") : v);

/** Contact (Figma 236:908 / 237:921) and Message sent (346:2367): hero, ways to reach us, the form or the sent panel, visit. */
export async function ContactView({ order, find, sent = false }: { order?: string; find?: string; sent?: boolean }) {
  const s = await getSettings();
  const links = contactLinks(s);
  let name = "";
  let email = "";
  let phone = "";
  if (!sent) {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) {
      const { data: p } = await supabase.from("profiles").select("first_name, last_name, email, phone").eq("id", auth.user.id).maybeSingle();
      name = [p?.first_name, p?.last_name].filter(Boolean).join(" ");
      email = p?.email ?? auth.user.email ?? "";
      phone = p?.phone ?? "";
    }
  }
  const safeOrder = order && /^OO-\d{4,7}$/i.test(order) ? order.toUpperCase() : "";
  // From search "Ask us to find it": a perfume we don't stock yet.
  const wanted = find?.trim().slice(0, 80) ?? "";
  const address = s.atelier?.address ?? "Awolowo Road, Ikoyi";
  const place = `${address}, ${s.store.city}`;
  const h = s.atelier?.hours;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Oud & Origin, ${place}`)}`;

  const ways = [
    links.whatsapp && { title: "WhatsApp", text: "Best for order questions. Send photos of a bottle or a gift you have in mind.", href: links.whatsapp, cta: "Chat on WhatsApp" },
    links.email && { title: "Email", text: "For longer questions, wholesale and press.", href: links.email, cta: "Email us" },
    links.instagram && { title: "Instagram", text: `See new batches first, and message us there too${links.instagramHandle ? ` at ${links.instagramHandle}` : ""}.`, href: links.instagram, cta: "Open Instagram" },
  ].filter((w): w is { title: string; text: string; href: string; cta: string } => !!w);
  const channels = [links.whatsapp && "on WhatsApp", links.email && "by email", "with the form below"].filter(Boolean) as string[];

  return (
    <>
      <section className="flex flex-col-reverse bg-peach lg:min-h-150 lg:flex-row">
        <div className="flex flex-col justify-center gap-5 px-4 py-10 lg:w-1/2 lg:gap-6 lg:px-12 lg:py-18">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Contact</p>
          <h1 className="max-w-150 text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]" data-reveal>Talk to a person about perfume</h1>
          <p className="max-w-150 text-[15px] leading-[1.5] lg:text-[17px]">
            Ask about an order, a gift or a scent you are trying to find. Message us {channels.length > 1 ? `${channels.slice(0, -1).join(", ")} or ${channels.at(-1)}` : channels[0]}, or come to the atelier on {address}.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            {links.whatsapp ? (
              <a href={links.whatsapp} target="_blank" rel="noreferrer" className={BTN_SOLID}>Chat on WhatsApp</a>
            ) : null}
            <a href="#write-to-us" className={links.whatsapp ? BTN_OUTLINE : BTN_SOLID}>Send a message</a>
            {!links.whatsapp && <Link href="/track" className={BTN_OUTLINE}>Track an order</Link>}
          </div>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
          <Image src="/images/about/oud-burner.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      {ways.length > 0 && (
        <section aria-labelledby="ways" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="ways" className="text-h2">{ways.length === 1 ? "Another way to reach us" : `${["", "", "Two", "Three"][ways.length]} ways to reach us`}</h2>
            <p className="text-[15px] text-soft">Have your order number ready if it is about an order.</p>
          </div>
          <div className={cn("grid gap-4 lg:gap-6", ways.length === 3 ? "lg:grid-cols-3" : ways.length === 2 ? "lg:grid-cols-2" : "lg:max-w-108")}>
            {ways.map((w, i) => (
              <div key={w.title} className={cn("flex flex-col gap-4 p-6 lg:min-h-64 lg:p-8", i === 0 ? "bg-ink text-on-ink" : "bg-panel")}>
                <p className={cn("text-[13px]", i === 0 ? "text-[#e2b38a]" : "text-caramel")}>{String(i + 1).padStart(2, "0")}</p>
                <h3 className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">{w.title}</h3>
                <p className={cn("flex-1 text-[15px] leading-[1.5]", i === 0 ? "text-[#d8d2c8]" : "text-soft")}>{w.text}</p>
                <a
                  href={w.href}
                  target="_blank"
                  rel="noreferrer"
                  className={cn("flex h-[52px] w-full items-center justify-center px-8 text-btn-lg", i === 0 ? "bg-canvas text-ink hover:bg-panel" : "border border-ink hover:bg-ink hover:text-on-ink")}
                >
                  {w.cta}
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      <section id="write-to-us" aria-labelledby="write" className="flex scroll-mt-24 flex-col gap-8 border-t border-line px-4 py-12 lg:flex-row lg:gap-24 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-4 lg:w-105 lg:shrink-0">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Write to us</p>
          <h2 id="write" className="text-h2">Send us a message</h2>
          <p className="text-[15px] leading-[1.5] text-soft">We reply by email within a working day. If it is about an order, add the order number and we can look it up straight away.</p>
        </div>
        {sent ? (
          <SentPanel whatsapp={links.whatsapp} />
        ) : (
          <ContactForm whatsapp={links.whatsapp} defaults={{ name, email, phone, order: safeOrder, topic: safeOrder ? "order" : wanted ? "other" : "", message: wanted ? `Could you find ${wanted} for me?` : "" }} />
        )}
      </section>

      <section aria-labelledby="visit" className="flex flex-col bg-panel lg:flex-row">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-155 lg:w-1/2">
          <Image src="/images/products/amber-meridian-03.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col gap-5 px-4 py-12 lg:w-1/2 lg:pt-20 lg:pr-12 lg:pb-20 lg:pl-20">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Visit</p>
          <h2 id="visit" className="text-h2">Smell them at the atelier</h2>
          <p className="text-[16px] lg:text-[17px]">{place}</p>
          {h && (
            <dl className="flex flex-col pt-2">
              {([["Monday to Friday", h.mon_fri], ["Saturday", h.sat], ["Sunday", h.sun]] as const).map(([d, v]) => (
                <div key={d} className="flex justify-between gap-4 border-b border-line py-3.5 text-[15px]">
                  <dt>{d}</dt>
                  <dd className="text-soft tabular-nums">{hours(v)}</dd>
                </div>
              ))}
            </dl>
          )}
          <a href={maps} target="_blank" rel="noreferrer" className={cn(BTN_SOLID, "mt-3 self-start")}>Get directions</a>
        </div>
      </section>
    </>
  );
}
