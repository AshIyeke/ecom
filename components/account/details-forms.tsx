"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteAccount, updateConsent, updateDetails, type FormState } from "@/lib/actions/account";
import type { Profile } from "@/lib/data/account";
import { cn } from "@/lib/utils";

const label = "text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
const input = "h-12 w-full border border-ink bg-canvas px-4 text-[14px] placeholder:text-soft aria-[invalid=true]:border-berry disabled:border-line disabled:text-soft";
const box =
  "size-[18px] shrink-0 cursor-pointer appearance-none border border-ink bg-canvas checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22><path d=%22M3.5 8.5l3 3 6-7%22 stroke=%22%23FFFEFC%22 stroke-width=%221.6%22/></svg>')] checked:bg-center checked:bg-no-repeat";

function Err({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="text-[13px] text-berry">{children}</p> : null;
}

/** Your details (Figma 221:1187): names, email (read only), phone with +234, birthday, Save changes. */
export function DetailsForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateDetails, { status: "idle" });
  const err = state.fieldErrors ?? {};
  const f = (name: string) => ({ id: name, name, "aria-invalid": !!err[name] || undefined, "aria-describedby": err[name] ? `${name}-err` : undefined });
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="first_name" className={label}>First name</label>
          <input {...f("first_name")} defaultValue={profile.firstName ?? ""} autoComplete="given-name" required className={input} />
          <Err id="first_name-err">{err.first_name}</Err>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="last_name" className={label}>Last name</label>
          <input {...f("last_name")} defaultValue={profile.lastName ?? ""} autoComplete="family-name" placeholder="Last name" className={input} />
          <Err id="last_name-err">{err.last_name}</Err>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" value={profile.email} readOnly disabled aria-describedby="email-hint" className={input} />
        <p id="email-hint" className="text-[12px] text-soft">Verified. Sign-in codes and receipts go here. To change it, message us.</p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="phone" className={label}>Phone</label>
        <div className={cn("flex h-12 items-center border bg-canvas has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-caramel", err.phone ? "border-berry" : "border-ink")}>
          <span className="flex h-full items-center border-r border-ink pr-3.5 pl-4 text-[14px]">+234</span>
          <input
            {...f("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="801 234 5678"
            defaultValue={profile.phone?.replace(/^\+234/, "") ?? ""}
            className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-[14px] placeholder:text-soft focus-visible:outline-none"
          />
        </div>
        {err.phone ? <Err id="phone-err">{err.phone}</Err> : <p className="text-[12px] text-soft">For delivery texts and the rider. Choose what we send in Alerts.</p>}
      </div>
      <div className="flex flex-col gap-2 sm:max-w-[288px]">
        <label htmlFor="birthday" className={label}>Birthday (optional)</label>
        <input {...f("birthday")} type="date" defaultValue={profile.birthday ?? ""} className={input} />
        <Err id="birthday-err">{err.birthday}</Err>
      </div>
      <div className="flex flex-wrap items-center gap-5 pt-2">
        <button type="submit" disabled={pending} className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60 max-sm:w-full">
          {pending ? "Saving…" : "Save changes"}
        </button>
        <p aria-live="polite" className={cn("text-[13px]", state.status === "error" ? "text-berry" : "text-soft")}>
          {state.status === "ok" ? "Saved just now" : state.status === "error" ? state.message : null}
        </p>
      </div>
    </form>
  );
}

/** Delete your account (Figma 221:1231): opens a confirm box under the row. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, { status: "idle" });
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="flex max-w-[592px] flex-col gap-1.5">
          <h2 className="text-[20px] font-light uppercase lg:text-[22px]">Delete your account</h2>
          <p className="text-[14px] text-soft">Removes your details, addresses and wishlist. Past orders stay on our books for tax, without your name on the account.</p>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="flex h-11 shrink-0 items-center justify-center border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:border-berry hover:text-berry">
            Delete account
          </button>
        )}
      </div>
      {open && (
        <form action={action} className="flex flex-col gap-4 border border-berry p-5">
          <p className="text-[14px]">This removes your sign-in, details, addresses, wishlist and alerts. It can&rsquo;t be undone.</p>
          <label className="flex cursor-pointer items-center gap-3 text-[14px]">
            <input type="checkbox" name="confirm" className={box} />
            I understand. Delete my account.
          </label>
          <div className="flex flex-wrap items-center gap-5">
            <button type="submit" disabled={pending} className="flex h-11 items-center justify-center bg-berry px-5 text-[12px] font-medium tracking-[0.08em] text-on-ink uppercase hover:bg-[#8f0021] disabled:opacity-60">
              {pending ? "Deleting…" : "Delete account"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
              Keep my account
            </button>
          </div>
          {state.status === "error" && <p role="alert" className="text-[13px] text-berry">{state.message}</p>}
        </form>
      )}
    </div>
  );
}

type Prefs = { marketing_email: boolean; marketing_sms: boolean; marketing_whatsapp: boolean; updates_sms: boolean; updates_whatsapp: boolean };

function ToggleRow({ k, title, note, on, flip, pending }: { k: keyof Prefs; title: string; note: string; on: Prefs; flip: (k: keyof Prefs) => void; pending: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line py-5">
      <div className="flex min-w-0 flex-col gap-1">
        <p id={`${k}-t`} className="text-[15px] font-medium">{title}</p>
        <p className="text-[14px] text-soft">{note}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on[k]}
        aria-labelledby={`${k}-t`}
        disabled={pending}
        onClick={() => flip(k)}
        className={cn("relative h-[22px] w-10 shrink-0 rounded-full transition-colors disabled:opacity-60", on[k] ? "bg-ink" : "bg-[#ddd6cc]")}
      >
        <span aria-hidden className={cn("absolute top-[3px] size-4 rounded-full bg-canvas transition-[left]", on[k] ? "left-[21px]" : "left-[3px]")} />
      </button>
    </div>
  );
}

/** Alerts and emails (Figma 221:1453): one toggle per channel, saved as soon as it is flipped. */
export function ConsentToggles({ profile }: { profile: Profile }) {
  const start0: Prefs = {
    marketing_email: profile.marketing.email,
    marketing_sms: profile.marketing.sms,
    marketing_whatsapp: profile.marketing.whatsapp,
    updates_sms: profile.orderUpdates.sms,
    updates_whatsapp: profile.orderUpdates.whatsapp,
  };
  const [prefs, setPrefs] = useState(start0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const flip = (key: keyof Prefs) => {
    const before = prefs;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    start(async () => {
      const fd = new FormData();
      for (const [k, v] of Object.entries(next)) if (v) fd.set(k, "on");
      const r = await updateConsent({ status: "idle" }, fd);
      if (r.status === "error") {
        setPrefs(before);
        setMsg({ ok: false, text: r.message ?? "That didn't save." });
      } else setMsg({ ok: true, text: "Saved" });
    });
  };

  const group = "pt-7 text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
  return (
    <div className="flex flex-col">
      <p className={group}>Email</p>
      <div className="flex items-center justify-between gap-6 border-b border-line py-5">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[15px] font-medium">Back-in-stock alerts and order emails</p>
          <p className="text-[14px] text-soft">Always on: receipts, order updates and the alerts you set below.</p>
        </div>
        <span className="shrink-0 text-[13px] text-soft">On</span>
      </div>
      <ToggleRow on={prefs} flip={flip} pending={pending} k="marketing_email" title="New batches and offers" note="About one email a month, before a new harvest batch goes on sale." />
      <p className={group}>Order updates</p>
      <ToggleRow on={prefs} flip={flip} pending={pending} k="updates_sms" title="Text messages" note="Packed, with rider and delivered, to the phone in your details." />
      <ToggleRow on={prefs} flip={flip} pending={pending} k="updates_whatsapp" title="WhatsApp" note="The same updates in WhatsApp, with a link to track the rider." />
      <p className={group}>News by phone</p>
      <ToggleRow on={prefs} flip={flip} pending={pending} k="marketing_sms" title="Texts from the house" note="New batches and restocks by text. Rarely." />
      <ToggleRow on={prefs} flip={flip} pending={pending} k="marketing_whatsapp" title="WhatsApp from the house" note="New batches and restocks on WhatsApp. Rarely." />
      <p aria-live="polite" className={cn("min-h-5 pt-3 text-[13px]", msg?.ok ? "text-soft" : "text-berry")}>{pending ? "Saving…" : msg?.text}</p>
    </div>
  );
}
