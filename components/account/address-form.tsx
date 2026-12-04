"use client";

import { useActionState, useEffect, useState } from "react";
import { saveAddress, type FormState } from "@/lib/actions/account";
import type { Address } from "@/lib/data/account";
import { NIGERIAN_STATES } from "@/lib/domain/checkout";
import { cn } from "@/lib/utils";

const label = "text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
const input = "h-12 w-full border border-ink bg-canvas px-4 text-[14px] placeholder:text-soft aria-[invalid=true]:border-berry";
const LABELS = ["Home", "Work"] as const;

function Err({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="text-[13px] text-berry">{children}</p> : null;
}

/** Add an address (Figma 221:927): name and phone, street and area, state and landmark, Save as chips, default box. */
export function AddressForm({ address, onDone }: { address?: Address; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAddress, { status: "idle" });
  const err = state.fieldErrors ?? {};
  const id = address?.id ?? "new";
  const startLabel = address?.label ?? "Home";
  const [kind, setKind] = useState<string>((LABELS as readonly string[]).includes(startLabel) ? startLabel : "Other");
  const [custom, setCustom] = useState((LABELS as readonly string[]).includes(startLabel) ? "" : startLabel);
  useEffect(() => {
    if (state.status === "ok") onDone?.();
  }, [state, onDone]);

  const f = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!err[name] || undefined,
    "aria-describedby": err[name] ? `${id}-${name}-err` : undefined,
  });

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {address && <input type="hidden" name="id" value={address.id} />}
      <input type="hidden" name="country" value="Nigeria" />
      <input type="hidden" name="label" value={kind === "Other" ? custom.trim() || "Other" : kind} />

      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-recipient_name`} className={label}>Full name</label>
          <input {...f("recipient_name")} defaultValue={address?.recipientName ?? ""} autoComplete="name" className={input} />
          <Err id={`${id}-recipient_name-err`}>{err.recipient_name}</Err>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-phone`} className={label}>Phone</label>
          <div className={cn("flex h-12 items-center border bg-canvas has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-caramel", err.phone ? "border-berry" : "border-ink")}>
            <span className="flex h-full items-center border-r border-ink pr-3.5 pl-4 text-[14px]">+234</span>
            <input
              {...f("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="801 234 5678"
              defaultValue={address?.phone?.replace(/^\+234/, "") ?? ""}
              className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-[14px] placeholder:text-soft focus-visible:outline-none"
            />
          </div>
          <Err id={`${id}-phone-err`}>{err.phone}</Err>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-street`} className={label}>Street</label>
          <input {...f("street")} defaultValue={address?.street} placeholder="e.g. 12 Admiralty Way" autoComplete="address-line1" required className={input} />
          <Err id={`${id}-street-err`}>{err.street}</Err>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-area`} className={label}>Area</label>
          <input {...f("area")} defaultValue={address?.area ?? ""} placeholder="e.g. Lekki Phase 1" autoComplete="address-level3" className={input} />
          <p className="text-[12px] text-soft">Same-day delivery covers most of Lagos. Areas outside it show next-day.</p>
          <Err id={`${id}-area-err`}>{err.area}</Err>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-state`} className={label}>State</label>
          <select {...f("state")} defaultValue={address?.state ?? "Lagos"} className={cn(input, "cursor-pointer")}>
            {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <Err id={`${id}-state-err`}>{err.state}</Err>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-landmark`} className={label}>Landmark for the rider (optional)</label>
          <input {...f("landmark")} defaultValue={address?.landmark ?? ""} placeholder="e.g. blue gate opposite the filling station" className={input} />
          <Err id={`${id}-landmark-err`}>{err.landmark}</Err>
        </div>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={cn(label, "mb-3")}>Save as</legend>
        <div className="flex flex-wrap gap-2">
          {[...LABELS, "Other"].map((l) => (
            <label key={l} className={cn("flex h-10 cursor-pointer items-center px-4 text-[12px] font-medium tracking-[0.03em] uppercase has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-caramel", kind === l ? "bg-ink text-on-ink" : "border border-ink hover:bg-canvas")}>
              <input type="radio" name="label_kind" value={l} checked={kind === l} onChange={() => setKind(l)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
        {kind === "Other" && (
          <div className="flex flex-col gap-2 sm:max-w-sm">
            <label htmlFor={`${id}-label-custom`} className="sr-only">Name this address</label>
            <input id={`${id}-label-custom`} value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={30} placeholder="e.g. Mum's house" aria-invalid={!!err.label || undefined} className={input} />
          </div>
        )}
        <Err id={`${id}-label-err`}>{err.label}</Err>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 text-[14px]">
        <input
          type="checkbox"
          name="is_default"
          defaultChecked={address?.isDefault}
          className="size-[18px] shrink-0 cursor-pointer appearance-none border border-ink bg-canvas checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22><path d=%22M3.5 8.5l3 3 6-7%22 stroke=%22%23FFFEFC%22 stroke-width=%221.6%22/></svg>')] checked:bg-center checked:bg-no-repeat"
        />
        Use this as my default address
      </label>

      <div className="flex flex-wrap items-center gap-5 pt-2">
        <button type="submit" disabled={pending} className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60 max-sm:w-full">
          {pending ? "Saving…" : "Save address"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
            Cancel
          </button>
        )}
        {state.status === "error" && state.message && <p role="alert" className="text-[13px] text-berry">{state.message}</p>}
      </div>
    </form>
  );
}
