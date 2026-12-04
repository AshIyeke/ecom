"use client";

import { useActionState } from "react";
import { requestSignInCode, type SignInState } from "@/lib/actions/auth";

/** Email field + Send me a code (Figma 205:521). */
export function SignInForm({ next, email }: { next: string; email?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestSignInCode, { status: "idle" });
  const error = state.status === "error" ? state.message : null;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          placeholder="you@example.com"
          defaultValue={state.email ?? email}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? "email-error" : undefined}
          className="h-[52px] w-full border border-ink bg-canvas px-4 text-[14px] placeholder:text-soft aria-[invalid=true]:border-berry"
        />
        {error && <p id="email-error" role="alert" className="text-[13px] text-berry">{error}</p>}
      </div>
      <button type="submit" disabled={pending} className="flex h-[52px] w-full items-center justify-center bg-ink px-6 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60">
        {pending ? "Sending…" : "Send me a code"}
      </button>
    </form>
  );
}
