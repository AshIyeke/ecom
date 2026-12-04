"use client";

import { useState, useTransition } from "react";
import { applyDiscountCode, removeDiscountCode } from "@/lib/actions/bag";

/** "Promo or gift card code" field + outline APPLY (Figma 194:491). */
export function DiscountForm({ current, problem }: { current: string | null; problem?: string | null }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (current) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-4 border border-ink bg-canvas px-4 py-3 text-[14px]">
          <span>Code <b className="font-medium uppercase">{current}</b> {problem ? "not applied" : "applied"}</span>
          <button type="button" disabled={pending} onClick={() => start(async () => { await removeDiscountCode(); })} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
            Remove
          </button>
        </div>
        {problem && <p role="alert" className="text-meta text-berry">{problem}</p>}
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await applyDiscountCode(code);
          if (!res.ok) setError(res.message ?? "That code isn't valid.");
          else setCode("");
        });
      }}
    >
      <div className="flex gap-2">
        <label htmlFor="discount-code" className="sr-only">Promo or gift card code</label>
        <input
          id="discount-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Promo or gift card code"
          autoComplete="off"
          aria-invalid={!!error || undefined}
          aria-describedby={error ? "discount-error" : undefined}
          className="h-[52px] min-w-0 flex-1 border border-ink bg-canvas px-4 text-[14px] placeholder:text-soft focus-visible:outline-caramel"
        />
        <button type="submit" disabled={pending || !code.trim()} className="h-[52px] shrink-0 border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink disabled:opacity-40">
          {pending ? "…" : "Apply"}
        </button>
      </div>
      {error && <p id="discount-error" role="alert" className="mt-2 text-meta text-berry">{error}</p>}
    </form>
  );
}
