"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { resendSignInCode, verifySignInCode, type SignInState } from "@/lib/actions/auth";
import { RESEND_AFTER_S, SIGN_IN_CODE_LENGTH as LEN } from "@/lib/auth/code";
import { cn } from "@/lib/utils";

/**
 * Enter your code (Figma 206:563): one box per digit over a single real input (paste and
 * one-time-code autofill work), Sign in, "Resend code in 0:42" and Use a different email.
 */
export function CodeForm({ next, sentAt, changeHref }: { next: string; sentAt: string | null; changeHref: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(verifySignInCode, { status: "idle" });
  const [resent, resend, resending] = useActionState<SignInState>(resendSignInCode, { status: "idle" });
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const error = state.status === "error" ? state.message : null;

  // Resend timer: from when the code went out (or was resent).
  const [from, setFrom] = useState(() => (sentAt ? Date.parse(sentAt) : 0));
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);
  const [lastResent, setLastResent] = useState(resent);
  if (resent !== lastResent) {
    setLastResent(resent);
    if (resent.status === "sent" && now !== null) setFrom(now); // within a second of the resend
  }
  const wait = now === null ? RESEND_AFTER_S : Math.max(0, Math.ceil((from + RESEND_AFTER_S * 1000 - now) / 1000));

  return (
    <>
      <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="next" value={next} />
        <div className="flex flex-col gap-2">
          <label htmlFor="code" className="sr-only">
            {LEN}-digit code
          </label>
          <div className="relative">
            <input
              id="code"
              name="code"
              value={value}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, LEN);
                setValue(v);
                if (v.length === LEN && value.length < LEN) window.setTimeout(() => formRef.current?.requestSubmit(), 0);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={LEN}
              required
              autoFocus
              aria-invalid={!!error || undefined}
              aria-describedby={error ? "code-error" : undefined}
              className="absolute inset-0 z-10 size-full cursor-text opacity-0"
            />
            <div aria-hidden className="flex gap-2">
              {Array.from({ length: LEN }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "flex h-14 min-w-0 flex-1 items-center justify-center border bg-canvas text-[22px] font-light tabular-nums",
                    error ? "border-berry" : "border-ink",
                    focused && i === Math.min(value.length, LEN - 1) && "outline-2 outline-offset-2 outline-caramel",
                  )}
                >
                  {value[i] ?? ""}
                </span>
              ))}
            </div>
          </div>
          {error && (
            <p id="code-error" role="alert" className="text-[13px] text-berry">
              {error}
            </p>
          )}
        </div>
        <button type="submit" disabled={pending} className="flex h-[52px] w-full items-center justify-center bg-ink px-6 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60">
          {pending ? "Checking…" : "Sign in"}
        </button>
      </form>

      <div className="flex items-center justify-between gap-4">
        {wait > 0 ? (
          <p className="tabular text-[13px] text-soft">
            Resend code in {Math.floor(wait / 60)}:{String(wait % 60).padStart(2, "0")}
          </p>
        ) : (
          <form action={resend}>
            <button type="submit" disabled={resending} className="text-[13px] underline underline-offset-2 disabled:opacity-60">
              {resending ? "Sending…" : "Send a new code"}
            </button>
          </form>
        )}
        <Link href={changeHref} className="text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
          Use a different email
        </Link>
      </div>
      {resent.message && (
        <p aria-live="polite" className={cn("-mt-2 text-[13px]", resent.status === "error" ? "text-berry" : "text-soft")}>
          {resent.message}
        </p>
      )}
    </>
  );
}
