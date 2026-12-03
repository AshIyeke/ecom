"use client";

import { useActionState } from "react";
import { requestSignInCode, type SignInState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestSignInCode, { status: "idle" });
  return (
    <form action={action} className="mt-8 flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          defaultValue={state.email}
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "email-error" : undefined}
        />
        <FieldError id="email-error">{state.status === "error" ? state.message : null}</FieldError>
      </div>
      <Button type="submit" block disabled={pending}>{pending ? "Sending…" : "Send me a code"}</Button>
    </form>
  );
}
