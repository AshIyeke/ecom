"use client";

import { useState } from "react";
import { DELIVERY_AREAS, type DeliveryZone } from "@/lib/delivery-areas";

export type CheckOption = { name: string; price: string; when: string };

const OTHER_STATE = "__state";
const OTHER_COUNTRY = "__country";

/** "Choose your area, state or country" + Check delivery (Figma 228:847). Options and prices come from settings via props. */
export function DeliveryCheck({ options }: { options: Record<DeliveryZone, CheckOption[]> }) {
  const [place, setPlace] = useState("");
  const [shown, setShown] = useState<string | null>(null);

  const zoneOf = (p: string): DeliveryZone | null => {
    if (p === OTHER_STATE) return "nationwide";
    if (p === OTHER_COUNTRY) return "worldwide";
    for (const z of Object.keys(DELIVERY_AREAS) as DeliveryZone[]) if ((DELIVERY_AREAS[z] as readonly string[]).includes(p)) return z;
    return null;
  };
  const zone = shown ? zoneOf(shown) : null;
  const label = shown === OTHER_STATE ? "another Nigerian state" : shown === OTHER_COUNTRY ? "another country" : shown;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <form
        className="flex flex-col sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (place) setShown(place);
        }}
      >
        <label htmlFor="delivery-place" className="sr-only">Your area, state or country</label>
        <div className="relative min-w-0 sm:flex-1">
          <select
            id="delivery-place"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            className="h-[52px] w-full appearance-none border border-ink bg-canvas pr-10 pl-4 text-[15px] invalid:text-soft"
            required
          >
            <option value="" disabled>Choose your area, state or country</option>
            <optgroup label="Lagos">
              {[...DELIVERY_AREAS.sameDay, ...DELIVERY_AREAS.nextDay].map((a) => <option key={a}>{a}</option>)}
            </optgroup>
            <optgroup label="Nigeria">
              {DELIVERY_AREAS.nationwide.map((a) => <option key={a}>{a}</option>)}
              <option value={OTHER_STATE}>Another state</option>
            </optgroup>
            <optgroup label="Abroad">
              {DELIVERY_AREAS.worldwide.map((a) => <option key={a}>{a}</option>)}
              <option value={OTHER_COUNTRY}>Another country</option>
            </optgroup>
          </select>
          <svg aria-hidden viewBox="0 0 8 6" className="pointer-events-none absolute top-1/2 right-4 h-1.5 w-2 -translate-y-1/2 fill-ink"><path d="M0 0h8L4 6z" /></svg>
        </div>
        <button type="submit" className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Check delivery</button>
      </form>
      <div aria-live="polite">
        {zone && (
          <div className="flex flex-col bg-canvas p-5">
            <p className="pb-2 text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">To {label}</p>
            {options[zone].map((o) => (
              <div key={o.name} className="flex items-baseline justify-between gap-4 border-t border-line py-2.5 text-[14px]">
                <span><span className="font-medium">{o.name}</span> <span className="text-soft">· {o.when}</span></span>
                <span className="shrink-0 font-semibold tabular-nums">{o.price}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
