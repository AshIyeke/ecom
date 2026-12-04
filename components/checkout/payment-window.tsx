"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Countdown, CopyButton } from "@/components/checkout/transfer-parts";
import { IconClose } from "@/components/ui/icons";
import { naira } from "@/lib/format";

type Account = { bank: string; accountName: string; accountNumber: string; expiresAt: string };

/**
 * Bank transfer waiting panel (Figma 577:5428) and the payment window over it (577:5594):
 * held-for-you timer, amount and narration, "Reopen payment window" / "I've sent it".
 * The window opens on arrival; Escape or the scrim closes it and focus returns to the opener.
 */
export function TransferPanel({ number, total, account, holdEnds, sent }: { number: string; total: number; account: Account; holdEnds: string; sent: boolean }) {
  const [open, setOpen] = useState(!sent);
  const [checking, setChecking] = useState(sent);
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = (document.activeElement as HTMLElement) ?? null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      opener.current?.focus?.();
    };
  }, [open]);

  const sentIt = () => {
    setOpen(false);
    setChecking(true);
    router.replace(`?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(window.location.search)), sent: "1" })}`, { scroll: false });
  };

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-b border-[#e2ded8] py-3 text-[13px]">
      <span className="text-soft">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );

  return (
    <div className="flex flex-col pt-2 pb-10">
      <div className="flex flex-col gap-6 bg-panel p-5 sm:flex-row sm:gap-12 lg:p-8">
        <div className="flex shrink-0 flex-col gap-1.5">
          <p className="text-[12px] font-medium text-soft">Held for you</p>
          <p className="text-[56px] leading-none font-light lg:text-[76px]">
            <Countdown until={account.expiresAt} bare />
          </p>
          <p className="text-[13px] text-caramel">Hold ends {holdEnds}</p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          {row("Amount to send", `${naira(total)}, the exact amount`)}
          {row("Narration", number)}
          {row("Account number", "In your payment window. It is only for this order.")}
          <div className="flex flex-col gap-3 pt-5 sm:flex-row">
            <button type="button" onClick={() => setOpen(true)} className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">
              Reopen payment window
            </button>
            <button type="button" onClick={sentIt} className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-canvas">
              I&rsquo;ve sent it
            </button>
          </div>
          {checking && (
            <p role="status" className="pt-3.5 text-[13px] text-soft">
              Thank you. We&rsquo;re checking with the bank; this page moves on by itself once it lands, usually within a minute.
            </p>
          )}
          <Link href="/checkout" className="self-start pt-3.5 text-[13px] font-medium underline underline-offset-2">
            Pay by card or USSD instead
          </Link>
        </div>
      </div>
      <p className="pt-3.5 text-[13px] text-soft">
        If your money lands after {holdEnds.replace(/( today|, .*)$/, "")} and the bottles are still free, your order goes ahead. If someone else has bought them, we send the money back in full the same day.
      </p>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 sm:items-start sm:pt-[129px]" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="pay-window-title" className="max-h-full w-full overflow-y-auto bg-canvas px-4 pt-5 pb-6 sm:w-[520px] sm:px-8 sm:pt-7 sm:pb-8">
            <span aria-hidden className="mx-auto -mt-1 mb-4 block h-1 w-9 bg-[#d9d4cc] sm:hidden" />
            <div className="flex items-center justify-between pb-4">
              <h2 id="pay-window-title" className="text-[22px] font-light">Pay by bank transfer</h2>
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close" className="-mr-2.5 flex size-11 items-center justify-center">
                <IconClose />
              </button>
            </div>
            <div className="flex flex-col gap-1 pt-1 pb-5">
              <p className="text-[12px] font-medium text-soft">Send exactly</p>
              <p className="tabular text-[40px] leading-tight font-light sm:text-[48px]">{naira(total)}</p>
            </div>
            <dl className="bg-panel px-5 py-1">
              {[
                ["Bank", account.bank, null],
                ["Account number", account.accountNumber, "Copy account number"],
                ["Account name", account.accountName, null],
                ["Narration", number, "Copy narration"],
              ].map(([label, value, copy], i, all) => (
                <div key={label} className={`flex items-center justify-between gap-4 py-3.5 ${i < all.length - 1 ? "border-b border-[#e2ded8]" : ""}`}>
                  <div className="flex flex-col gap-[3px]">
                    <dt className="text-[12px] text-soft">{label}</dt>
                    <dd className="tabular text-[15px] font-medium">{value}</dd>
                  </div>
                  {copy && <CopyButton value={value!} label={copy} />}
                </div>
              ))}
            </dl>
            <p className="flex gap-2 pt-4 pb-5 text-[13px] text-soft">
              <span aria-hidden className="mt-[5px] size-2 shrink-0 rounded-full bg-caramel" />
              <span>
                This account closes in <Countdown until={account.expiresAt} bare />, at {holdEnds.replace(/( today|, .*)$/, "")}. It is only for this order.
              </span>
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button type="button" onClick={sentIt} className="flex h-[52px] items-center sm:flex-1 justify-center bg-ink px-3 whitespace-nowrap text-btn-lg text-on-ink hover:bg-[#33332f]">
                I&rsquo;ve sent the money
              </button>
              <Link href="/checkout" className="flex h-[52px] items-center sm:flex-1 justify-center border border-ink px-3 whitespace-nowrap text-btn-lg hover:bg-panel">
                Change payment method
              </Link>
            </div>
            <p className="pt-4 text-[12px] text-soft">Use any Nigerian bank app or USSD. We never see your bank login.</p>
          </div>
        </div>
      )}
    </div>
  );
}
