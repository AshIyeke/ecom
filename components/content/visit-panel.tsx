import Image from "next/image";
import type { ShopSettings } from "@/lib/data/settings";
import { BTN_SOLID } from "@/components/content/questions";
import { clock } from "@/lib/format";
import { cn } from "@/lib/utils";

const hours = (v: string) => (v.toLowerCase() === "closed" ? "Closed" : /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/.test(v) ? v.split("-").map((t) => clock(t.trim())).join(" to ") : v);

/** "Smell them at the atelier" (Figma Contact 236:908, Newsletter 603:5541): photo, address, opening hours from Settings → Atelier, directions. */
export function VisitPanel({ settings: s }: { settings: ShopSettings }) {
  const address = s.atelier?.address ?? "Awolowo Road, Ikoyi";
  const place = `${address}, ${s.store.city}`;
  const h = s.atelier?.hours;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Oud & Origin, ${place}`)}`;
  return (
    <section id="visit-the-atelier" aria-labelledby="visit" className="flex scroll-mt-24 flex-col bg-panel lg:flex-row">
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
  );
}
