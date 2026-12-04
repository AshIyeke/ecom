"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { buyAgain } from "@/lib/actions/account";

/** Buy again: a button, or an underlined caps link (`asLink`, order cards). */
export function BuyAgain({ number, asLink = false, className, label = "Buy again" }: { number: string; asLink?: boolean; className?: string; label?: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null);
  return (
    <div className={className}>
      {asLink ? (
        <button type="button" disabled={pending} onClick={() => start(async () => setResult(await buyAgain(number)))} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft disabled:opacity-60">
          {pending ? "Adding…" : label}
        </button>
      ) : (
        <button type="button" disabled={pending} onClick={() => start(async () => setResult(await buyAgain(number)))} className="flex h-[52px] w-full items-center justify-center bg-ink px-5 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60 lg:h-11 lg:w-auto lg:text-[12px]">
          {pending ? "Adding…" : label}
        </button>
      )}
      <p aria-live="polite" className={asLink ? "mt-1 max-w-48 text-right text-[12px] text-soft empty:hidden" : "mt-2 text-meta font-normal text-soft"}>
        {result &&
          (result.added > 0 ? (
            <>
              Added to your bag{result.skipped ? `; ${result.skipped} no longer in stock` : ""}. <Link href="/bag" className="text-ink underline">View bag</Link>
            </>
          ) : (
            "Those bottles are out of stock just now."
          ))}
      </p>
    </div>
  );
}
