"use client";

import { useState, useTransition } from "react";
import { applyDiscountCode, removeDiscountCode } from "@/lib/actions/bag";

export function DiscountForm({ current }: { current: string | null }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (current) {
    return (
      <div className="mt-5 flex items-center justify-between border-t border-line pt-5 text-body">
        <span>Code <b className="font-medium">{current}</b> applied</span>
        <button type="button" disabled={pending} onClick={() => start(async () => { await removeDiscountCode(); })} className="text-meta underline underline-offset-2">
          Remove
        </button>
      </div>
    );
  }
  return (
    <form
      className="mt-5 border-t border-line pt-5"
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
      <label htmlFor="discount-code" className="text-meta">Discount or credit code</label>
      <div className="mt-2 flex">
        <input
          id="discount-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          aria-invalid={!!error || undefined}
          aria-describedby={error ? "discount-error" : undefined}
          className="h-11 min-w-0 flex-1 border border-line bg-canvas px-3 text-body uppercase focus-visible:border-ink"
        />
        <button type="submit" disabled={pending || !code.trim()} className="h-11 shrink-0 border border-ink px-4 text-btn-sm hover:bg-ink hover:text-on-ink disabled:opacity-40">
          {pending ? "…" : "Apply"}
        </button>
      </div>
      {error && <p id="discount-error" role="alert" className="mt-2 text-meta text-berry">{error}</p>}
    </form>
  );
}
