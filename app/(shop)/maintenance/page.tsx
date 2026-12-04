import Image from "next/image";
import { getSettings } from "@/lib/data/settings";
import { contactLinks } from "@/lib/contact-links";
import { Logo } from "@/components/layout/logo";

export const metadata = { title: "Back shortly", robots: { index: false } };

/**
 * Maintenance (Figma 244:1106 / 244:1126): a full-screen layer over the shop frame (the proxy rewrites every
 * shop URL here, so the layout can't tell by path). Message from Settings → Shop open or closed.
 */
export default async function Maintenance() {
  const s = await getSettings().catch(() => null);
  const links = s ? contactLinks(s) : null;
  const reach = links?.whatsapp ? { href: links.whatsapp, label: "Chat on WhatsApp" } : links?.email ? { href: links.email, label: "Email us" } : null;
  return (
    <div className="fixed inset-0 z-[55] flex flex-col overflow-y-auto bg-canvas lg:flex-row">
      <div className="order-first flex justify-center bg-canvas py-5 lg:hidden">
        <Logo size={[22, 25]} />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-10 bg-peach px-4 py-8 lg:min-h-dvh lg:w-1/2 lg:flex-none lg:py-12 lg:pr-18 lg:pl-12">
        <Logo size={[22, 25]} className="hidden self-start lg:inline" />
        <div className="flex flex-col gap-5 lg:gap-6">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Back soon</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">We are updating the shop</h1>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">
            {s?.maintenance?.message ?? "The shop is closed for a short update."} Orders already placed are still being packed and delivered.
          </p>
        </div>
        {reach ? (
          <p className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink pt-5 text-[15px]">
            Question about an order?
            <a href={reach.href} target="_blank" rel="noreferrer" className="text-[13px] font-medium tracking-[0.03em] uppercase underline underline-offset-2">{reach.label}</a>
          </p>
        ) : (
          <span />
        )}
      </div>
      <div className="relative order-first aspect-[390/260] shrink-0 lg:order-none lg:aspect-auto lg:min-h-dvh lg:flex-1">
        <Image src="/images/products/smoked-agarwood-07.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </div>
  );
}
