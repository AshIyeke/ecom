"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OrderSummaryClient } from "./order-summary-client";
import { getCheckoutQuote, placeOrder } from "@/lib/actions/checkout";
import { setGiftOptions } from "@/lib/actions/bag";
import { NIGERIAN_STATES } from "@/lib/domain/checkout";
import type { Quote } from "@/lib/data/bag";
import type { DeliveryMethod } from "@/lib/data/settings";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

type Prefill = {
  email?: string | null;
  phone?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  street?: string | null;
  area?: string | null;
  state?: string | null;
  landmark?: string | null;
};

type Props = {
  methods: DeliveryMethod[];
  cutoff: string;
  atelierAddress: string;
  initialQuote: Quote;
  prefill: Prefill;
  gift: { wrap?: boolean; message?: string; hide_prices?: boolean };
  giftWrapFee: number;
  messageMax: number;
  holdMinutes: number;
  summaryLines: { id: string; name: string; detail: string; qty: number; total: number }[];
};

const PAYMENTS = [
  { id: "card", label: "Card", detail: "Visa, Mastercard, Verve. Secured by Paystack." },
  { id: "bank_transfer", label: "Bank transfer", detail: "We give you an account number to pay into." },
  { id: "ussd", label: "USSD", detail: "Pay from your phone with your bank's code." },
] as const;

function methodLine(m: DeliveryMethod, cutoff: string) {
  if (m.id === "same-day") return `${m.window ?? "Evening"} today, order by ${cutoff}`;
  if (m.id === "next-day") return `${m.window ?? "Daytime"} tomorrow`;
  if (m.id === "pickup") return `From our atelier${m.where ? `, ${m.where}` : ""}`;
  return m.days ?? "";
}

export function CheckoutForm({ methods, cutoff, atelierAddress, initialQuote, prefill, gift: initialGift, giftWrapFee, messageMax, holdMinutes, summaryLines }: Props) {
  const [delivery, setDelivery] = useState<string>("");
  const [payment, setPayment] = useState<string>("card");
  const [quote, setQuote] = useState(initialQuote);
  const [gift, setGift] = useState({ wrap: !!initialGift.wrap, message: initialGift.message ?? "", hide_prices: !!initialGift.hide_prices });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [bagChanged, setBagChanged] = useState(false);
  const [pending, start] = useTransition();
  const [quoting, startQuote] = useTransition();

  // Re-price whenever the delivery method or gift wrap changes.
  useEffect(() => {
    if (!delivery) return;
    startQuote(async () => {
      const q = await getCheckoutQuote(delivery);
      if (q) setQuote(q);
    });
  }, [delivery]);

  const saveGift = (next: typeof gift) => {
    setGift(next);
    startQuote(async () => {
      await setGiftOptions(next);
      const q = await getCheckoutQuote(delivery || null);
      if (q) setQuote(q);
    });
  };

  const needsAddress = delivery && delivery !== "pickup";
  const worldwide = delivery === "worldwide";
  const lagosOnly = delivery === "same-day" || delivery === "next-day";

  const submit = (form: FormData) => {
    setFormError(null);
    setErrors({});
    const v = (k: string) => (form.get(k) as string | null) ?? undefined;
    start(async () => {
      await setGiftOptions(gift);
      const res = await placeOrder({
        email: v("email") ?? "",
        phone: v("phone") ?? "",
        first_name: v("first_name") ?? "",
        last_name: v("last_name") ?? "",
        delivery: (delivery || undefined) as never,
        street: v("street"),
        area: v("area"),
        state: lagosOnly ? "Lagos" : v("state"),
        country: v("country"),
        landmark: v("landmark"),
        payment: payment as never,
        marketing: form.get("marketing") === "on",
        whatsapp_updates: form.get("whatsapp_updates") === "on",
        note: v("note"),
      });
      if (res.ok) {
        window.location.assign(res.redirect);
        return;
      }
      setFormError(res.message);
      setErrors(res.fieldErrors ?? {});
      setBagChanged(!!res.bagChanged);
      const first = res.fieldErrors && Object.keys(res.fieldErrors)[0];
      if (first) document.getElementsByName(first)[0]?.focus();
    });
  };

  const err = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <form action={submit} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
      <div className="flex flex-col gap-10">
        {formError && (
          <div role="alert" className="border border-berry bg-canvas p-4 text-body text-berry">
            {formError} {bagChanged && <Link href="/bag" className="text-ink underline underline-offset-2">Review your bag</Link>}
          </div>
        )}

        <fieldset>
          <legend className="text-btn-lg mb-5">1. Contact</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={prefill.email ?? ""} {...err("email")} />
              <FieldError id="email-error">{errors.email}</FieldError>
            </div>
            <div>
              <Label htmlFor="first_name">First name</Label>
              <Input id="first_name" name="first_name" autoComplete="given-name" required defaultValue={prefill.first_name ?? ""} {...err("first_name")} />
              <FieldError id="first_name-error">{errors.first_name}</FieldError>
            </div>
            <div>
              <Label htmlFor="last_name">Last name</Label>
              <Input id="last_name" name="last_name" autoComplete="family-name" required defaultValue={prefill.last_name ?? ""} {...err("last_name")} />
              <FieldError id="last_name-error">{errors.last_name}</FieldError>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" required defaultValue={prefill.phone ?? ""} {...err("phone")} />
              <FieldError id="phone-error">{errors.phone}</FieldError>
              {!errors.phone && <p className="mt-2 text-meta font-normal text-soft">For the rider, and only about this order.</p>}
            </div>
          </div>
        </fieldset>

        <fieldset aria-describedby={errors.delivery ? "delivery-error" : undefined}>
          <legend className="text-btn-lg mb-5">2. Delivery</legend>
          <div className="grid gap-2">
            {methods.map((m) => {
              const on = delivery === m.id;
              const fee = m.fee_ngn ?? m.fee_from_ngn ?? 0;
              return (
                <label key={m.id} className={cn("flex cursor-pointer items-start gap-4 border p-4 transition-colors", on ? "border-ink" : "border-line hover:border-soft")}>
                  <input type="radio" name="delivery" value={m.id} checked={on} onChange={() => setDelivery(m.id)} className="mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none rounded-full border border-ink checked:border-[6px]" />
                  <span className="flex-1">
                    <span className="block text-body font-medium">{m.name}</span>
                    <span className="block text-meta font-normal text-soft">{methodLine(m, cutoff)}</span>
                    {m.id === "worldwide" && m.duties && <span className="block text-meta font-normal text-soft">Duties {m.duties}.</span>}
                  </span>
                  <span className="tabular text-body">{fee === 0 ? "Free" : `${m.fee_from_ngn ? "From " : ""}${naira(fee)}`}</span>
                </label>
              );
            })}
          </div>
          <FieldError id="delivery-error">{errors.delivery}</FieldError>

          {delivery === "pickup" && (
            <p className="mt-4 bg-sage-bg p-4 text-body text-sage">We&rsquo;ll email you when it&rsquo;s ready to collect from {atelierAddress}. Bring your order number.</p>
          )}

          {needsAddress && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {worldwide && (
                <div className="sm:col-span-2">
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" name="country" autoComplete="country-name" {...err("country")} />
                  <FieldError id="country-error">{errors.country}</FieldError>
                </div>
              )}
              <div className="sm:col-span-2">
                <Label htmlFor="street">House number and street</Label>
                <Input id="street" name="street" autoComplete="address-line1" defaultValue={prefill.street ?? ""} {...err("street")} />
                <FieldError id="street-error">{errors.street}</FieldError>
              </div>
              <div>
                <Label htmlFor="area">{worldwide ? "City" : "Area"}</Label>
                <Input id="area" name="area" autoComplete="address-level2" placeholder={worldwide ? "" : "Lekki Phase 1"} defaultValue={prefill.area ?? ""} {...err("area")} />
                <FieldError id="area-error">{errors.area}</FieldError>
              </div>
              {!worldwide && (
                <div>
                  <Label htmlFor="state">State</Label>
                  {lagosOnly ? (
                    <Input id="state" name="state" value="Lagos" readOnly aria-readonly className="bg-panel" />
                  ) : (
                    <Select id="state" name="state" defaultValue={prefill.state ?? ""} {...err("state")}>
                      <option value="" disabled>Choose a state</option>
                      {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                    </Select>
                  )}
                  <FieldError id="state-error">{errors.state}</FieldError>
                </div>
              )}
              <div className="sm:col-span-2">
                <Label htmlFor="landmark">Landmark or directions <span className="font-normal text-soft">(optional)</span></Label>
                <Input id="landmark" name="landmark" placeholder="Opposite the filling station, blue gate" defaultValue={prefill.landmark ?? ""} />
              </div>
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend className="text-btn-lg mb-5">3. Is it a gift?</legend>
          <Checkbox
            label={<>Gift wrap it, {naira(giftWrapFee)}. <span className="text-soft">Boxed in our paper with a ribbon.</span></>}
            checked={gift.wrap}
            onChange={(e) => saveGift({ ...gift, wrap: e.target.checked })}
          />
          <Checkbox
            className="mt-3"
            label="Hide prices on the delivery note"
            checked={gift.hide_prices}
            onChange={(e) => saveGift({ ...gift, hide_prices: e.target.checked })}
          />
          <div className="mt-4">
            <Label htmlFor="gift-message">Gift message <span className="font-normal text-soft">(optional, handwritten on a card)</span></Label>
            <Textarea
              id="gift-message"
              maxLength={messageMax}
              value={gift.message}
              onChange={(e) => setGift({ ...gift, message: e.target.value })}
              onBlur={() => saveGift(gift)}
              className="min-h-24"
            />
            <p className="tabular mt-1 text-right text-meta font-normal text-soft">{gift.message.length}/{messageMax}</p>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-btn-lg mb-5">4. Payment</legend>
          <div className="grid gap-2">
            {PAYMENTS.map((p) => {
              const on = payment === p.id;
              return (
                <label key={p.id} className={cn("flex cursor-pointer items-start gap-4 border p-4", on ? "border-ink" : "border-line hover:border-soft")}>
                  <input type="radio" name="payment" value={p.id} checked={on} onChange={() => setPayment(p.id)} className="mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none rounded-full border border-ink checked:border-[6px]" />
                  <span>
                    <span className="block text-body font-medium">{p.label}</span>
                    <span className="block text-meta font-normal text-soft">
                      {p.id === "bank_transfer" ? `${p.detail} We hold your items for ${holdMinutes} minutes.` : p.detail}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className="mt-6 flex flex-col gap-3">
            <Checkbox name="whatsapp_updates" label="Send delivery updates on WhatsApp too" />
            <Checkbox name="marketing" label="Email me about new harvests, restocks and quiet sales. Unsubscribe any time." />
          </div>
          <div className="mt-6">
            <Label htmlFor="note">Note for us <span className="font-normal text-soft">(optional)</span></Label>
            <Textarea id="note" name="note" maxLength={300} className="min-h-20" />
          </div>
        </fieldset>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <OrderSummaryClient quote={quote} lines={summaryLines} deliveryChosen={!!delivery} busy={quoting}>
          <Button type="submit" block className="mt-6" disabled={pending || quoting}>
            {pending ? "Placing your order…" : delivery ? `Pay ${naira(quote.total)}` : "Choose delivery to continue"}
          </Button>
          <p className="mt-3 text-meta font-normal text-soft">
            By placing your order you agree to our <Link href="/terms" className="underline">terms</Link>. We&rsquo;ll use your details as our{" "}
            <Link href="/privacy" className="underline">privacy notice</Link> explains.
          </p>
        </OrderSummaryClient>
      </div>
    </form>
  );
}
