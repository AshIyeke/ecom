"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { setStockAlert, type AlertState } from "@/lib/actions/wishlist";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, FieldHint, Input, Label } from "@/components/ui/input";

export function AlertForm({ variantId, email, phone }: { variantId: string; email: string; phone: string }) {
  const [state, action, pending] = useActionState<AlertState, FormData>(setStockAlert, { status: "idle" });
  const [wa, setWa] = useState(false);
  const fe = state.fieldErrors ?? {};

  if (state.status === "ok") {
    return (
      <div className="mt-8 bg-sage-bg p-6" role="status">
        <p className="text-body font-medium text-sage">You&rsquo;re on the list.</p>
        <p className="mt-2 text-body text-ink">We&rsquo;ll email {state.message}{wa ? " and send a WhatsApp" : ""} when it&rsquo;s back.</p>
        <p className="mt-4 text-meta font-normal text-soft">
          Signed in? Manage alerts in <Link href="/account/alerts" className="text-ink underline underline-offset-2">your account</Link>.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 flex flex-col gap-5" noValidate>
      <input type="hidden" name="variantId" value={variantId} />
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={email}
          aria-invalid={!!fe.email || undefined} aria-describedby={fe.email ? "email-error" : undefined} />
        <FieldError id="email-error">{fe.email}</FieldError>
      </div>
      <Checkbox name="whatsapp" label="Also tell me on WhatsApp" checked={wa} onChange={(e) => setWa(e.target.checked)} />
      {wa && (
        <div>
          <Label htmlFor="phone">WhatsApp number</Label>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={phone} placeholder="0803 123 4567"
            aria-invalid={!!fe.phone || undefined} aria-describedby={fe.phone ? "phone-error" : "phone-hint"} />
          <FieldError id="phone-error">{fe.phone}</FieldError>
          {!fe.phone && <FieldHint id="phone-hint">Nigerian mobile. We only use it for this alert.</FieldHint>}
        </div>
      )}
      {state.status === "error" && state.message && <p role="alert" className="text-meta text-berry">{state.message}</p>}
      <Button type="submit" block disabled={pending}>{pending ? "Saving…" : "Notify me"}</Button>
    </form>
  );
}
