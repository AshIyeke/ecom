"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "@/lib/actions/contact";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Defaults = { name: string; email: string; phone: string; order: string; topic: string };

export function ContactForm({ defaults }: { defaults: Defaults }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, { status: "idle" });
  const fe = state.fieldErrors ?? {};
  const field = (k: string) => ({ "aria-invalid": !!fe[k] || undefined, "aria-describedby": fe[k] ? `${k}-error` : undefined });

  return (
    <form action={action} className="mt-10 flex max-w-xl flex-col gap-5" noValidate>
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" autoComplete="name" defaultValue={defaults.name} {...field("name")} />
          <FieldError id="name-error">{fe.name}</FieldError>
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={defaults.email} {...field("email")} />
          <FieldError id="email-error">{fe.email}</FieldError>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">Phone <span className="text-soft">(optional)</span></Label>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={defaults.phone} placeholder="0803 123 4567" {...field("phone")} />
          <FieldError id="phone-error">{fe.phone}</FieldError>
        </div>
        <div>
          <Label htmlFor="order">Order number <span className="text-soft">(optional)</span></Label>
          <Input id="order" name="order" defaultValue={defaults.order} placeholder="OO-10482" {...field("order")} />
          <FieldError id="order-error">{fe.order}</FieldError>
        </div>
      </div>
      <div>
        <Label htmlFor="topic">What&rsquo;s it about?</Label>
        <Select id="topic" name="topic" defaultValue={defaults.topic} {...field("topic")}>
          <option value="" disabled>Choose one</option>
          <option value="order">An order</option>
          <option value="return">A return or a problem with a bottle</option>
          <option value="advice">Help choosing a perfume</option>
          <option value="events">Gifts for an event, or a large order</option>
          <option value="other">Something else</option>
        </Select>
        <FieldError id="topic-error">{fe.topic}</FieldError>
      </div>
      <div>
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" name="message" maxLength={3000} {...field("message")} />
        <FieldError id="message-error">{fe.message}</FieldError>
      </div>
      {state.status === "error" && state.message && <p role="alert" className="text-body text-berry">{state.message}</p>}
      <Button type="submit" disabled={pending} className="self-start">{pending ? "Sending…" : "Send message"}</Button>
    </form>
  );
}
