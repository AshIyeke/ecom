import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { fontVars } from "@/lib/fonts";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found · Oud & Origin" };

/** Unmatched URLs (there are two root layouts, so this page brings its own html). Shop pages use (shop)/not-found.tsx. */
export default function GlobalNotFound() {
  return (
    <html lang="en-NG" className={fontVars}>
      <body className="min-h-dvh bg-canvas">
        <header className="border-b border-line px-edge py-6">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="font-logo text-[22px] tracking-[0.24em] uppercase">Oud <span className="italic tracking-normal">&amp;</span> Origin</a>
        </header>
        <main id="main" className="px-edge py-section mx-auto flex max-w-2xl flex-col items-start">
          <p className="text-eyebrow">404</p>
          <h1 className="text-h2 mt-3">This page isn&rsquo;t on the shelf</h1>
          <p className="text-body-lg mt-4 text-soft">The link may be old, or the perfume has moved. Try the shop or search instead.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild><Link href="/shop">Shop all</Link></Button>
            <Button asChild variant="secondary"><Link href="/search">Search</Link></Button>
          </div>
        </main>
      </body>
    </html>
  );
}
