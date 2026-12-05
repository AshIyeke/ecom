"use client";

import { useActionState, useState } from "react";
import { setStockAlert, type AlertState } from "@/lib/actions/wishlist";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, FieldHint, Input, Label } from "@/components/ui/input";

/** Sets the alert, then the action opens the confirmation (`confirm`). */
export function AlertForm({ variantId, email, phone }: { variantId: string; email: string; phone: string }) {
  const [state, action, pending] = useActionState<AlertState, FormData>(setStockAlert, { status: "idle" });
  const [wa, setWa] = useState(false);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="flex max-w-120 flex-col gap-5" noValidate>
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="confirm" value="1" />
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={email} className="bg-canvas"
          aria-invalid={!!fe.email || undefined} aria-describedby={fe.email ? "email-error" : undefined} />
        <FieldError id="email-error">{fe.email}</FieldError>
      </div>
      <Checkbox name="whatsapp" label="Also tell me on WhatsApp" checked={wa} onChange={(e) => setWa(e.target.checked)} />
      {wa && (
        <div>
          <Label htmlFor="phone">WhatsApp number</Label>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={phone} placeholder="0803 123 4567" className="bg-canvas"
            aria-invalid={!!fe.phone || undefined} aria-describedby={fe.phone ? "phone-error" : "phone-hint"} />
          <FieldError id="phone-error">{fe.phone}</FieldError>
          {!fe.phone && <FieldHint id="phone-hint">Nigerian mobile. We only use it for this alert.</FieldHint>}
        </div>
      )}
      <Checkbox name="priceDrop" label="Tell me if the price drops too" />
      {state.status === "error" && state.message && <p role="alert" className="text-meta text-berry">{state.message}</p>}
      {state.status === "ok" && <p role="status" className="text-meta">You&rsquo;re on the list. We&rsquo;ll email {state.message}.</p>}
      <Button type="submit" disabled={pending} className="sm:self-start">{pending ? "Saving…" : "Tell me when it's back"}</Button>
    </form>
  );
}
