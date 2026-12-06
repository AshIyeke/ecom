"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { payByLink } from "@/lib/actions/pay";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

const METHODS = [
  { id: "card", label: "Card" },
  { id: "bank_transfer", label: "Bank transfer" },
] as const;

/** "Kept for you for 28 more minutes": counts down, and shows the ended state when it runs out. */
export function MinutesLeft({ until, initial }: { until: string; initial: number }) {
  const router = useRouter();
  const left = () => Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 60_000));
  const [m, setM] = useState(initial);
  useEffect(() => {
    const t = window.setInterval(() => {
      const n = left();
      setM(n);
      if (n <= 0) {
        window.clearInterval(t);
        router.refresh();
      }
    }, 15_000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  return <>{m === 1 ? "1 more minute" : `${m} more minutes`}</>;
}

function Radio({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-ink">
      {on && <span className="size-2.5 rounded-full bg-ink" />}
    </span>
  );
}

/** Pay with Card or Bank transfer, then the total and the pay button (a bar fixed to the bottom on the phone, Figma 441:127). */
export function PayForm({ number, token, total }: { number: string; token: string; total: number }) {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("card");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const pay = () =>
    start(async () => {
      setError(null);
      const r = await payByLink({ number, token, method });
      if (!r.ok) {
        setError(r.message);
        router.refresh();
        return;
      }
      if (r.redirect.startsWith("/")) router.push(r.redirect);
      else window.location.assign(r.redirect);
    });

  return (
    <>
      <fieldset className="mt-4">
        <legend className="text-[13px] font-medium">Pay with</legend>
        <div className="mt-0.5 flex flex-col">
          {METHODS.map((x) => (
            <label key={x.id} className="flex min-h-11 cursor-pointer items-center gap-3 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-caramel">
              <input type="radio" name="method" value={x.id} checked={method === x.id} onChange={() => setMethod(x.id)} className="sr-only" />
              <Radio on={method === x.id} />
              <span className={cn("text-[15px]", method === x.id && "font-medium")}>{x.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="h-36 lg:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 border-t border-line bg-canvas px-4 pt-3 pb-5 lg:static lg:mt-8 lg:border-t-0 lg:p-0">
        <p className="flex items-baseline justify-between">
          <span className="text-[14px] text-soft">Total</span>
          <span className="text-[18px] font-medium tabular-nums">{naira(total)}</span>
        </p>
        <button
          type="button"
          onClick={pay}
          disabled={pending}
          className="flex h-13 w-full items-center justify-center bg-ink px-5 text-[13px] font-medium tracking-[0.08em] text-on-ink uppercase hover:bg-[#33332f] disabled:opacity-60"
        >
          {pending ? "Opening payment…" : `Pay ${naira(total)}`}
        </button>
        <p role="alert" className="text-[13px] font-medium text-berry empty:hidden">{error ?? ""}</p>
      </div>
    </>
  );
}
