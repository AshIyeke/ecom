"use client";

import { useActionState, useState } from "react";
import { deleteAccount, updateConsent, updateDetails, type FormState } from "@/lib/actions/account";
import type { Profile } from "@/lib/data/account";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, FieldHint, Input, Label } from "@/components/ui/input";

function Saved({ state }: { state: FormState }) {
  return (
    <p aria-live="polite" className={state.status === "error" ? "text-meta text-berry" : "text-meta font-normal text-sage"}>
      {state.status === "idle" ? null : state.message}
    </p>
  );
}

export function DetailsForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateDetails, { status: "idle" });
  const err = state.fieldErrors ?? {};
  const f = (name: string, label: string, props: React.ComponentProps<"input">, optional = false) => (
    <div>
      <Label htmlFor={name}>{label}{optional && <span className="font-normal text-soft"> (optional)</span>}</Label>
      <Input id={name} name={name} aria-invalid={!!err[name] || undefined} aria-describedby={err[name] ? `${name}-err` : undefined} {...props} />
      <FieldError id={`${name}-err`}>{err[name]}</FieldError>
    </div>
  );
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      {f("first_name", "First name", { defaultValue: profile.firstName ?? "", autoComplete: "given-name", required: true })}
      {f("last_name", "Last name", { defaultValue: profile.lastName ?? "", autoComplete: "family-name" }, true)}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={profile.email} readOnly disabled aria-describedby="email-hint" />
        <FieldHint id="email-hint">You sign in with this. To change it, contact us.</FieldHint>
      </div>
      {f("phone", "Phone", { defaultValue: profile.phone ?? "", type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "0803 123 4567" }, true)}
      {f("birthday", "Birthday", { defaultValue: profile.birthday ?? "", type: "date" }, true)}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save details"}</Button>
        <Saved state={state} />
      </div>
    </form>
  );
}

export function ConsentForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateConsent, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-8">
      <fieldset>
        <legend className="text-body font-medium">Order updates</legend>
        <p className="mt-1 mb-4 text-body text-soft">Email always. Add WhatsApp or SMS to hear when the rider sets off.</p>
        <div className="flex flex-col gap-3">
          <Checkbox checked disabled readOnly label="Email" />
          <Checkbox name="updates_whatsapp" defaultChecked={profile.orderUpdates.whatsapp} label="WhatsApp" />
          <Checkbox name="updates_sms" defaultChecked={profile.orderUpdates.sms} label="SMS" />
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-body font-medium">News from the house</legend>
        <p className="mt-1 mb-4 text-body text-soft">New harvests, restocks and quiet sales. About once a month.</p>
        <div className="flex flex-col gap-3">
          <Checkbox name="marketing_email" defaultChecked={profile.marketing.email} label="Email" />
          <Checkbox name="marketing_whatsapp" defaultChecked={profile.marketing.whatsapp} label="WhatsApp" />
          <Checkbox name="marketing_sms" defaultChecked={profile.marketing.sms} label="SMS" />
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save preferences"}</Button>
        <Saved state={state} />
      </div>
    </form>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, { status: "idle" });
  if (!open) {
    return (
      <Button variant="secondary" size="sm" className="border-berry text-berry hover:bg-berry hover:text-on-ink" onClick={() => setOpen(true)}>
        Delete my account
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4 border border-berry p-5">
      <p className="text-body">
        This removes your sign-in, details, addresses, wishlist and alerts. We keep past orders for our tax records, without your account.
        It can&rsquo;t be undone.
      </p>
      <Checkbox name="confirm" label="I understand. Delete my account." />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending} className="border-berry bg-berry hover:bg-[#8f0021]">
          {pending ? "Deleting…" : "Delete account"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Keep my account</Button>
      </div>
      {state.status === "error" && <FieldError>{state.message}</FieldError>}
    </form>
  );
}
