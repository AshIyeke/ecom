"use client";

import { useActionState } from "react";
import { resendSignInCode, verifySignInCode, type SignInState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

export function CodeForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(verifySignInCode, { status: "idle" });
  const [resent, resend, resending] = useActionState<SignInState>(resendSignInCode, { status: "idle" });
  const error = state.status === "error" ? state.message : null;
  return (
    <>
      <form action={action} className="mt-8 flex flex-col gap-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <div>
          <Label htmlFor="code">Code</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={8}
            required
            autoFocus
            className="h-14 text-[22px] tracking-[0.3em] tabular-nums"
            aria-invalid={!!error || undefined}
            aria-describedby={error ? "code-error" : undefined}
          />
          <FieldError id="code-error">{error}</FieldError>
        </div>
        <Button type="submit" block disabled={pending}>{pending ? "Checking…" : "Sign in"}</Button>
      </form>
      <form action={resend} className="mt-4">
        <Button type="submit" variant="secondary" block disabled={resending}>{resending ? "Sending…" : "Send a new code"}</Button>
        <p aria-live="polite" className={`mt-2 text-meta ${resent.status === "error" ? "text-berry" : "font-normal text-soft"}`}>
          {resent.message}
        </p>
      </form>
    </>
  );
}
