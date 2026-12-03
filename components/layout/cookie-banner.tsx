"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/input";
import { saveCookieConsent } from "@/lib/actions/consent";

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

/** NDPA consent: Reject all and Accept all carry equal weight; Choose opens the per-purpose panel. */
export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    // Read the cookie after hydration so server and client render the same first frame.
    const first = window.setTimeout(() => {
      if (!readConsent()) setOpen(true);
    }, 0);
    const reopen = () => setOpen(true);
    window.addEventListener("oo:cookies", reopen);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("oo:cookies", reopen);
    };
  }, []);

  const save = (choice: CookieChoice) => {
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(choice))}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
    setOpen(false);
    setChoosing(false);
    void saveCookieConsent(choice);
  };

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-label="Cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-canvas p-4 shadow-[0_-8px_24px_rgba(27,27,25,0.08)] lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-[440px] lg:border lg:p-6"
    >
      <h2 className="text-eyebrow">Cookies</h2>
      <p className="mt-3 text-body text-soft">
        We use cookies to keep your bag and sign-in working. With your say-so we also use them to see what people look at and to show you our perfumes elsewhere.{" "}
        <Link href="/cookies" className="underline underline-offset-2">Read more</Link>
      </p>
      {choosing && (
        <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5">
          <Checkbox label={<><b className="font-medium">Needed</b>: bag, sign-in, checkout. Always on.</>} checked disabled readOnly />
          <Checkbox label={<><b className="font-medium">Analytics</b>: which pages people visit, so we can fix what is slow.</>} checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
          <Checkbox label={<><b className="font-medium">Marketing</b>: ads for our perfumes on other sites.</>} checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
        </div>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" onClick={() => save({ necessary: true, analytics: false, marketing: false })}>Reject all</Button>
        <Button variant="secondary" size="sm" onClick={() => save({ necessary: true, analytics: true, marketing: true })}>Accept all</Button>
      </div>
      {choosing ? (
        <Button variant="primary" size="sm" block className="mt-2" onClick={() => save({ necessary: true, analytics, marketing })}>Save my choices</Button>
      ) : (
        <button type="button" onClick={() => setChoosing(true)} className="mt-3 w-full text-center text-meta underline underline-offset-2">Choose cookies</button>
      )}
    </div>
  );
}
