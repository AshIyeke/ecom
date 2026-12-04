"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { saveCookieConsent } from "@/lib/actions/consent";
import { cn } from "@/lib/utils";

export type CookieChoice = { necessary: true; analytics: boolean; marketing: boolean };
const COOKIE = "oo_consent";

function readConsent(): CookieChoice | null {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw.split("=")[1]));
  } catch {
    return null;
  }
}

const BTN = "flex h-[52px] items-center justify-center px-7 text-btn-lg";
const LINK = "text-[12px] font-medium tracking-[0.03em] uppercase underline underline-offset-2";

/**
 * Cookie banner and preferences (Figma 240:964): bar fixed to the bottom (A, phone sheet C) with equal Reject all /
 * Accept all, the Choose cookies dialog (B) with a switch per purpose, and a "Cookie choices saved" toast (D).
 * The footer's Cookies link and CookieChoicesButton open the dialog through the `oo:cookies` event.
 */
export function CookieBanner() {
  const [bar, setBar] = useState(false);
  const [saved, setSaved] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const openChoices = useCallback(() => {
    const c = readConsent();
    setAnalytics(!!c?.analytics);
    setMarketing(!!c?.marketing);
    setSaved(false);
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    // Read the cookie after hydration so server and client render the same first frame.
    const first = window.setTimeout(() => {
      if (!readConsent()) setBar(true);
    }, 0);
    window.addEventListener("oo:cookies", openChoices);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("oo:cookies", openChoices);
    };
  }, [openChoices]);

  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(false), 5000);
    return () => window.clearTimeout(t);
  }, [saved]);

  const save = (choice: CookieChoice) => {
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(choice))}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
    setBar(false);
    dialog.current?.close();
    setSaved(true);
    void saveCookieConsent(choice);
  };
  const all = () => save({ necessary: true, analytics: true, marketing: true });

  return (
    <>
      {bar && (
        <section
          aria-labelledby="cookie-bar-title"
          className="fixed inset-x-0 bottom-0 z-50 flex flex-col gap-3 border-t border-ink bg-canvas px-4 pt-6 pb-5 lg:flex-row lg:items-center lg:gap-12 lg:px-12 lg:py-7"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 id="cookie-bar-title" className="text-[13px] font-medium tracking-[0.03em] uppercase">Cookies on this site</h2>
            <p className="text-[14px] leading-[1.5] text-soft lg:text-[15px]">
              We use cookies to keep your bag and sign-in working. With your OK we also use them to see which pages help shoppers, and to show our ads on other sites.
            </p>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="grid grid-cols-2 gap-2 lg:flex lg:gap-3">
              <button type="button" onClick={() => save({ necessary: true, analytics: false, marketing: false })} className={cn(BTN, "border border-ink hover:bg-panel")}>Reject all</button>
              <button type="button" onClick={all} className={cn(BTN, "bg-ink text-on-ink hover:bg-[#33332f]")}>Accept all</button>
            </div>
            <button type="button" onClick={openChoices} className={cn(LINK, "self-start lg:order-first lg:mr-6 lg:self-auto")}>Choose cookies</button>
          </div>
        </section>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="cookie-choices-title"
        className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-150 border border-ink bg-canvas p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="flex flex-col px-5 py-6 lg:px-10 lg:py-9">
          <div className="flex items-center justify-between gap-4 pb-3">
            <h2 id="cookie-choices-title" className="text-[24px] font-light uppercase lg:text-[28px]">Choose cookies</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="flex size-10 items-center justify-center text-[24px] font-light -mr-2">×</button>
          </div>
          <p className="pb-5 text-[15px] leading-[1.5] text-soft">Turn on only what you are happy with. You can change this at any time from the cookie policy.</p>
          <Row name="Essential" note="Always on" text="Keep your bag, sign-in and checkout working. These are always on." on locked />
          <Row name="Analytics" text="Show us which pages and perfumes people look at, so we can improve the shop." on={analytics} onFlip={() => setAnalytics((v) => !v)} />
          <Row name="Marketing" text="Let us show our ads on social media and measure them." on={marketing} onFlip={() => setMarketing((v) => !v)} />
          <div className="flex flex-col gap-3 border-t border-line pt-6 pb-5 sm:flex-row">
            <button type="button" onClick={() => save({ necessary: true, analytics, marketing })} className={cn(BTN, "border border-ink hover:bg-panel sm:flex-1")}>Save my choices</button>
            <button type="button" onClick={all} className={cn(BTN, "bg-ink text-on-ink hover:bg-[#33332f] sm:flex-1")}>Accept all</button>
          </div>
          <Link href="/cookies" onClick={() => dialog.current?.close()} className={cn(LINK, "self-start")}>Read the cookie policy</Link>
        </div>
      </dialog>

      {saved && (
        <div role="status" className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-between gap-4 bg-ink px-5 py-4 text-on-ink lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-98">
          <p className="text-[14px] font-medium">Cookie choices saved</p>
          <button type="button" onClick={openChoices} className="text-[12px] font-medium tracking-[0.03em] uppercase underline underline-offset-2">Change</button>
        </div>
      )}
    </>
  );
}

function Row({ name, note, text, on, locked, onFlip }: { name: string; note?: string; text: string; on: boolean; locked?: boolean; onFlip?: () => void }) {
  const id = `cookie-${name.toLowerCase()}`;
  return (
    <div className="flex items-center gap-6 border-t border-line py-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex items-center gap-2.5">
          <span id={id} className="text-[14px] font-medium tracking-[0.03em] uppercase">{name}</span>
          {note && <span className="text-[12px] text-caramel">{note}</span>}
        </p>
        <p className="text-[14px] leading-[1.5] text-soft">{text}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={id}
        aria-disabled={locked || undefined}
        onClick={locked ? undefined : onFlip}
        className={cn("relative h-[22px] w-10 shrink-0 rounded-full transition-colors motion-reduce:transition-none", locked ? "cursor-not-allowed bg-[#9a948c]" : on ? "bg-ink" : "bg-[#ddd6cc]")}
      >
        <span aria-hidden className={cn("absolute top-[3px] size-4 rounded-full bg-canvas transition-[left] motion-reduce:transition-none", on ? "left-[21px]" : "left-[3px]")} />
      </button>
    </div>
  );
}
