"use client";

import { useState, useTransition } from "react";
import { setGiftOptions } from "@/lib/actions/bag";
import { naira } from "@/lib/format";
import type { Bag } from "@/lib/data/bag";

/** "Gift wrap this order" + gift message (Figma 194:473). Saved to the bag; checkout shows the same choice. */
export function GiftOptions({ gift, fee, maxChars }: { gift: Bag["gift"]; fee: number; maxChars: number }) {
  const [wrap, setWrap] = useState(!!gift.wrap);
  const [message, setMessage] = useState(gift.message ?? "");
  const [pending, start] = useTransition();
  const save = (next: Partial<Bag["gift"]>) =>
    start(async () => {
      const merged = { ...gift, wrap, message: message || undefined, ...next };
      // A gift (wrapped, or with a card) never shows prices in the box.
      await setGiftOptions({ ...merged, hide_prices: !!(merged.wrap || merged.message) });
    });

  return (
    <section className="flex flex-col gap-4 border-b border-line py-5 lg:py-8" aria-busy={pending}>
      <label className="flex cursor-pointer items-center gap-3 text-[15px]">
        <input
          type="checkbox"
          checked={wrap}
          onChange={(e) => {
            setWrap(e.target.checked);
            save({ wrap: e.target.checked });
          }}
          className="peer sr-only"
        />
        <span aria-hidden className="flex size-[18px] shrink-0 items-center justify-center border border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramel">
          {wrap && <span className="h-[5px] w-[9px] -translate-y-px -rotate-45 border-b-[1.5px] border-l-[1.5px] border-on-ink" />}
        </span>
        <span className="flex-1">Gift wrap this order</span>
        <span className="tabular text-soft">{naira(fee)}</span>
      </label>
      <label htmlFor="gift-message" className="sr-only">Gift message</label>
      <textarea
        id="gift-message"
        value={message}
        maxLength={maxChars}
        onChange={(e) => setMessage(e.target.value)}
        onBlur={() => message !== (gift.message ?? "") && save({ message: message || undefined })}
        placeholder="Add a gift message. We print it on a card, and leave prices out of the box."
        rows={3}
        className="h-24 w-full resize-none border border-ink bg-canvas px-4 pt-3.5 text-[14px] placeholder:text-soft"
      />
    </section>
  );
}
