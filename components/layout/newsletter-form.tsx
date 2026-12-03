"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/lib/actions/newsletter";

export function NewsletterForm() {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeNewsletter, { status: "idle" });
  if (state.status === "ok") {
    return <p role="status" className="mt-6 text-body">Check your inbox to confirm. Nothing else arrives until you do.</p>;
  }
  return (
    <form action={action} className="mt-6">
      <label htmlFor="footer-email" className="sr-only">Email address</label>
      <div className="flex">
        <input
          id="footer-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email address"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "footer-email-error" : undefined}
          className="h-12 min-w-0 flex-1 border border-white/25 bg-transparent px-4 text-body text-on-ink placeholder:text-on-ink-soft focus-visible:border-on-ink"
        />
        <button type="submit" disabled={pending} className="h-12 shrink-0 border border-canvas bg-canvas px-5 text-btn-sm text-ink hover:bg-panel disabled:opacity-50">
          {pending ? "…" : "Sign up"}
        </button>
      </div>
      {state.status === "error" && (
        <p id="footer-email-error" role="alert" className="mt-2 text-meta text-[#ff8a9b]">{state.message}</p>
      )}
    </form>
  );
}
