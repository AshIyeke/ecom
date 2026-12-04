"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/lib/actions/newsletter";

/** Footer sign-up (Figma 10 Footer: 360 px field + 140 px Subscribe on desktop, stacked full width on phone). */
export function NewsletterForm() {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeNewsletter, { status: "idle" });
  if (state.status === "ok") {
    return <p role="status" className="text-body">Check your inbox to confirm. Nothing else arrives until you do.</p>;
  }
  return (
    <form action={action} className="w-full lg:w-auto">
      <label htmlFor="footer-email" className="sr-only">Email address</label>
      <div className="flex flex-col gap-7 lg:flex-row lg:gap-2">
        <input
          id="footer-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "footer-email-error" : undefined}
          className="h-[52px] w-full min-w-0 border border-on-ink-soft bg-transparent px-5 text-body text-on-ink placeholder:text-on-ink-soft focus-visible:border-on-ink lg:w-[360px] lg:px-6"
        />
        <button type="submit" disabled={pending} className="h-[52px] w-full shrink-0 bg-canvas px-7 text-btn-lg text-ink hover:bg-panel disabled:opacity-50 lg:w-[140px]">
          {pending ? "…" : "Subscribe"}
        </button>
      </div>
      {state.status === "error" && (
        <p id="footer-email-error" role="alert" className="mt-2 text-meta text-[#ff8a9b]">{state.message}</p>
      )}
    </form>
  );
}
