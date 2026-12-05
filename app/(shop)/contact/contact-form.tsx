"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { sendContactMessage, type ContactState } from "@/lib/actions/contact";
import { FieldError, Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Defaults = { name: string; email: string; phone: string; order: string; topic: string; message?: string };

export const TOPIC_LABELS: Record<string, string> = {
  order: "An order",
  return: "A return or a problem with a bottle",
  advice: "Help choosing a perfume",
  events: "Gifts for an event, or a large order",
  other: "Something else",
};

const field = "h-[52px] w-full border border-ink bg-canvas px-4 text-[15px] text-ink placeholder:text-soft aria-invalid:border-berry";
const label = "mb-2 flex gap-2 text-[13px] font-medium";

/** Send us a message (Figma 236:965), and in its place once sent the confirmation panel (346:2521). */
export function ContactForm({ defaults, whatsapp }: { defaults: Defaults; whatsapp: string | null }) {
  const [round, setRound] = useState(0);
  return <Round key={round} defaults={defaults} whatsapp={whatsapp} again={() => setRound((n) => n + 1)} />;
}

function Round({ defaults, whatsapp, again }: { defaults: Defaults; whatsapp: string | null; again: () => void }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, { status: "idle" });
  if (state.status === "sent") {
    return (
      <SentPanel whatsapp={whatsapp} again={again} first={state.first} email={state.email} rows={[["Topic", TOPIC_LABELS[state.topic]], ...(state.order ? [["Order number", state.order] as [string, string]] : []), ["Message", `“${state.text.length > 140 ? `${state.text.slice(0, 140).trimEnd()}…` : state.text}”`]]} />
    );
  }
  const fe = (state.status === "error" && state.fieldErrors) || {};
  const v = (state.status === "error" && state.values) || {};
  const aria = (k: string) => ({ "aria-invalid": !!fe[k] || undefined, "aria-describedby": fe[k] ? `${k}-error` : undefined });

  return (
    <form key={JSON.stringify(v)} action={action} className="flex min-w-0 flex-1 flex-col gap-5" noValidate>
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <input type="hidden" name="phone" value={defaults.phone} />
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div>
          <label htmlFor="name" className={label}>Your name</label>
          <input id="name" name="name" autoComplete="name" defaultValue={v.name ?? defaults.name} placeholder="First and last name" className={field} {...aria("name")} />
          <FieldError id="name-error">{fe.name}</FieldError>
        </div>
        <div>
          <label htmlFor="email" className={label}>Your email</label>
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={v.email ?? defaults.email} placeholder="So we can reply" className={field} {...aria("email")} />
          <FieldError id="email-error">{fe.email}</FieldError>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div>
          <label htmlFor="topic" className={label}>What is it about?</label>
          <Select id="topic" name="topic" defaultValue={v.topic || defaults.topic || "order"} className={cn(field, "h-[52px] text-[15px]")} {...aria("topic")}>
            {Object.entries(TOPIC_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Select>
          <FieldError id="topic-error">{fe.topic}</FieldError>
        </div>
        <div>
          <label htmlFor="order" className={label}>Order number <span className="font-normal text-soft">(optional)</span></label>
          <input id="order" name="order" defaultValue={v.order ?? defaults.order} placeholder="OO-10482" className={field} {...aria("order")} />
          <FieldError id="order-error">{fe.order}</FieldError>
        </div>
      </div>
      <div>
        <label htmlFor="message" className={label}>Your message</label>
        <textarea id="message" name="message" defaultValue={v.message ?? defaults.message} maxLength={3000} placeholder="Tell us what you need" className={cn(field, "h-40 resize-y py-4")} {...aria("message")} />
        <FieldError id="message-error">{fe.message}</FieldError>
      </div>
      {state.status === "error" && state.message && <p role="alert" className="text-[14px] text-berry">{state.message}</p>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <button type="submit" disabled={pending} className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60">
          {pending ? "Sending…" : "Send message"}
        </button>
        <p className="text-[13px] text-soft">We only use your details to reply to this message.</p>
      </div>
    </form>
  );
}

/** Message sent (Figma 346:2521). Without details (eg /contact/sent opened directly) it shows the short version. */
export function SentPanel({ first, email, rows, whatsapp, again }: { first?: string; email?: string; rows?: [string, string][]; whatsapp: string | null; again?: () => void }) {
  const another = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";
  return (
    <div role="status" className="flex min-w-0 flex-1 flex-col gap-5 bg-panel p-6 lg:p-12">
      <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">
        <span aria-hidden className="flex size-7 items-center justify-center bg-ink text-[13px] text-on-ink">✓</span>
        Message sent
      </p>
      <h3 className="text-[24px] leading-[1.15] font-light uppercase lg:text-[28px]">{first ? `Thanks, ${first}. ` : "Thanks. "}A person reads this, not a bot.</h3>
      <p className="text-[15px] leading-[1.5] text-soft">
        We reply within one working day{email ? <>, by email to <span className="text-ink">{email}</span></> : " by email"}. We&rsquo;ve sent you a copy of your message.
      </p>
      {rows && rows.length > 0 && (
        <dl className="flex flex-col">
          {rows.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1 border-b border-line py-3 sm:flex-row sm:gap-6">
              <dt className="shrink-0 text-[11px] font-medium tracking-[0.05em] text-soft uppercase sm:w-40 sm:pt-0.5">{k}</dt>
              <dd className="min-w-0 text-[15px] break-words">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-6">
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink">Chat on WhatsApp now</a>
        ) : (
          <Link href="/track" className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink">Track an order</Link>
        )}
        {again ? (
          <button type="button" onClick={again} className={cn(another, "self-start sm:self-auto")}>Send another message</button>
        ) : (
          <Link href="/contact#write-to-us" className={cn(another, "self-start sm:self-auto")}>Send another message</Link>
        )}
      </div>
    </div>
  );
}
