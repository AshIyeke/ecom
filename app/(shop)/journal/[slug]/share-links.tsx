"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

/** Share: WhatsApp and Copy link, with the short "Link copied" bar (Figma 306:1559, Link copied). */
export function ShareLinks({ path, title, className }: { path: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(t);
  }, [copied]);
  const url = () => `${window.location.origin}${path}`;
  return (
    <div className={cn("flex flex-wrap items-center gap-5", className)}>
      <span className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase">Share</span>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${title} ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}${path}`)}`}
        onClick={(e) => {
          e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`;
        }}
        target="_blank"
        rel="noreferrer"
        className={LINK}
      >
        WhatsApp
      </a>
      <button
        type="button"
        className={cn(LINK, copied && "text-caramel no-underline")}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url());
            setCopied(true);
          } catch {
            window.prompt("Copy this link", url());
          }
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
      <p
        role="status"
        className={cn(
          "fixed inset-x-4 bottom-4 z-40 bg-ink px-4 py-3.5 text-[14px] text-on-ink transition-opacity motion-reduce:transition-none lg:inset-x-auto lg:right-12 lg:bottom-8 lg:w-80",
          copied ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        {copied ? "Link copied" : ""}
      </p>
    </div>
  );
}
