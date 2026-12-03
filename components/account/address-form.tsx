"use client";

import { useActionState, useEffect } from "react";
import { saveAddress, type FormState } from "@/lib/actions/account";
import type { Address } from "@/lib/data/account";
import { NIGERIAN_STATES } from "@/lib/domain/checkout";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, Input, Label, Select } from "@/components/ui/input";

export function AddressForm({ address, onDone }: { address?: Address; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAddress, { status: "idle" });
  const err = state.fieldErrors ?? {};
  useEffect(() => {
    if (state.status === "ok") onDone?.();
  }, [state, onDone]);

  const field = (name: string, label: string, props: React.ComponentProps<"input"> = {}, optional = false) => (
    <div>
      <Label htmlFor={`${address?.id ?? "new"}-${name}`}>
        {label}{optional && <span className="font-normal text-soft"> (optional)</span>}
      </Label>
      <Input
        id={`${address?.id ?? "new"}-${name}`}
        name={name}
        aria-invalid={!!err[name] || undefined}
        aria-describedby={err[name] ? `${address?.id ?? "new"}-${name}-err` : undefined}
        {...props}
      />
      <FieldError id={`${address?.id ?? "new"}-${name}-err`}>{err[name]}</FieldError>
    </div>
  );

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      {address && <input type="hidden" name="id" value={address.id} />}
      <input type="hidden" name="country" value="Nigeria" />
      {field("label", "Name this address", { defaultValue: address?.label ?? "Home", maxLength: 30 })}
      {field("recipient_name", "Recipient", { defaultValue: address?.recipientName ?? "", autoComplete: "name" }, true)}
      <div className="sm:col-span-2">{field("street", "House number and street", { defaultValue: address?.street, autoComplete: "address-line1", required: true })}</div>
      {field("area", "Area", { defaultValue: address?.area ?? "", placeholder: "Lekki Phase 1", autoComplete: "address-level3" })}
      <div>
        <Label htmlFor={`${address?.id ?? "new"}-state`}>State</Label>
        <Select id={`${address?.id ?? "new"}-state`} name="state" defaultValue={address?.state ?? "Lagos"} aria-invalid={!!err.state || undefined}>
          {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <FieldError>{err.state}</FieldError>
      </div>
      <div className="sm:col-span-2">{field("landmark", "Landmark or directions", { defaultValue: address?.landmark ?? "" }, true)}</div>
      {field("phone", "Phone for the rider", { defaultValue: address?.phone ?? "", type: "tel", autoComplete: "tel", inputMode: "tel" }, true)}
      <div className="flex items-end pb-3">
        <Checkbox name="is_default" defaultChecked={address?.isDefault} label="Use as my default address" />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save address"}</Button>
        {onDone && <Button type="button" variant="ghost" size="sm" onClick={onDone}>Cancel</Button>}
        {state.status === "error" && !Object.keys(err).length && <FieldError>{state.message}</FieldError>}
      </div>
    </form>
  );
}
