"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { OrderSummaryClient, type SummaryLine } from "./order-summary-client";
import { getCheckoutQuote, placeOrder } from "@/lib/actions/checkout";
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
  /** "2 pm" */
  cutoff: string;
  initialQuote: Quote;
  prefill: Prefill;
  signedIn: boolean;
  holdMinutes: number;
  summaryLines: SummaryLine[];
  samplesLine: string | null;
  savingLabel: string;
};

/** Suggestions only: any area can be typed. */
const LAGOS_AREAS = [
  "Ikoyi", "Victoria Island", "Lekki Phase 1", "Lekki", "Ajah", "Oniru", "Banana Island", "Ikeja", "Ikeja GRA", "Maryland",
  "Yaba", "Surulere", "Gbagada", "Magodo", "Ogudu", "Ilupeju", "Apapa", "Festac", "Ikorodu", "Epe", "Sangotedo", "Chevron",
];

const OTHER = "__other";

const field = "h-12 w-full border border-ink bg-canvas px-4 text-[14px] text-ink placeholder:text-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel aria-invalid:border-berry";
const selectField = cn(field, "appearance-none pr-10");

/** Native select with the design's small filled caret (Figma "Caret"). */
function SelectBox(props: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select {...props} className={selectField} />
      <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-0 -translate-y-1/2 border-x-4 border-t-[5.6px] border-x-transparent border-t-ink" />
    </div>
  );
}

function Field({ id, label, error, children, className }: { id: string; label: React.ReactNode; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase">{label}</label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="text-meta text-berry">{error}</p>}
    </div>
  );
}

function Step({ n, title, action, children }: { n: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 border-b border-line pt-6 pb-7 lg:gap-5 lg:py-9">
      <div className="flex items-center justify-between">
        <legend className="float-left flex items-baseline gap-2.5 lg:gap-3">
          <span className="text-[13px] text-caramel lg:text-[14px]">{n}</span>
          <span className="text-[18px] font-light uppercase lg:text-[22px]">{title}</span>
        </legend>
        {action}
      </div>
      {children}
    </fieldset>
  );
}

function Option({ name, value, checked, onChange, title, detail, price, priceClass }: {
  name: string; value: string; checked: boolean; onChange: () => void; title: string; detail: string; price?: string; priceClass?: string;
}) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 bg-canvas p-3.5 lg:gap-3.5 lg:p-4", checked ? "border-[1.5px] border-ink" : "border border-ink")}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="size-[18px] shrink-0 cursor-pointer appearance-none rounded-full border border-ink bg-canvas checked:border-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[14px] font-medium lg:text-[15px]">{title}</span>
        <span className="text-[12px] text-soft lg:text-[13px]">{detail}</span>
      </span>
      {price && <span className={cn("tabular shrink-0 text-[14px] lg:text-[15px]", priceClass)}>{price}</span>}
    </label>
  );
}

function methodText(m: DeliveryMethod, cutoff: string): { title: string; detail: string; summary: string } {
  const where = m.where ?? "";
  const [street, district] = [where.split(",")[0]?.trim(), where.split(",").at(-1)?.trim()];
  switch (m.id) {
    case "same-day":
      return { title: "Same-day, Lagos", detail: `Today, if you order by ${cutoff}.`, summary: "Same-day delivery, Lagos" };
    case "next-day":
      return { title: "Next day, Lagos", detail: `Tomorrow${m.window ? `, between ${m.window.replace(" to ", " and ")}` : ""}.`, summary: "Next-day delivery, Lagos" };
    case "pickup":
      return { title: `Pick up at the ${district || "our"} atelier`, detail: `${street ? `${street}. ` : ""}We message you when it is ready.`, summary: "Atelier pickup" };
    case "nationwide":
      return { title: "Nationwide, Nigeria", detail: m.days ? `${m.days[0].toUpperCase()}${m.days.slice(1)}.` : "", summary: "Nationwide delivery" };
    default:
      return { title: "Outside Nigeria", detail: `${m.days ? `${m.days[0].toUpperCase()}${m.days.slice(1)}. ` : ""}${m.duties ? `Duties ${m.duties}.` : ""}`, summary: "Delivery outside Nigeria" };
  }
}

const PAYMENTS = [
  { id: "card", title: "Card", detail: () => "Visa, Mastercard or Verve." },
  { id: "bank_transfer", title: "Bank transfer", detail: (hold: number) => `We hold your order for ${hold} minutes while the transfer clears.` },
  { id: "ussd", title: "USSD", detail: () => "Pay from any Nigerian bank by dialling a code." },
] as const;

/** Checkout (Figma desktop 197:430, phone 198:433): four numbered steps, Pay now under the form, summary on the right. */
export function CheckoutForm({ methods, cutoff, initialQuote, prefill, signedIn, holdMinutes, summaryLines, samplesLine, savingLabel }: Props) {
  const [country, setCountry] = useState("Nigeria");
  const [state, setState] = useState(prefill.state || "Lagos");
  const [payment, setPayment] = useState<string>("card");
  const [quote, setQuote] = useState(initialQuote);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [bagChanged, setBagChanged] = useState(false);
  const [pending, start] = useTransition();
  const [quoting, startQuote] = useTransition();

  const abroad = country !== "Nigeria";
  const lagos = !abroad && state === "Lagos";
  const offered = methods.filter((m) =>
    abroad ? m.id === "worldwide" : lagos ? ["same-day", "next-day", "pickup"].includes(m.id) : ["nationwide", "pickup"].includes(m.id),
  );
  const [picked, setPicked] = useState<string>(offered[0]?.id ?? "");
  // When the address moves the options, fall back to the first one offered.
  const delivery = offered.some((m) => m.id === picked) ? picked : offered[0]?.id ?? "";

  useEffect(() => {
    if (!delivery) return;
    startQuote(async () => {
      const q = await getCheckoutQuote(delivery);
      if (q) setQuote(q);
    });
  }, [delivery]);

  const nationwide = methods.find((m) => m.id === "nationwide");
  const worldwide = methods.find((m) => m.id === "worldwide");
  const chosen = methods.find((m) => m.id === delivery);

  const submit = (form: FormData) => {
    setFormError(null);
    setErrors({});
    const v = (k: string) => ((form.get(k) as string | null) ?? "").trim() || undefined;
    const phone = v("phone") ?? "";
    start(async () => {
      const res = await placeOrder({
        email: v("email") ?? "",
        phone: phone.startsWith("+") || phone.startsWith("0") ? phone : `+234${phone.replace(/^234/, "")}`,
        first_name: v("first_name") ?? "",
        last_name: v("last_name") ?? "",
        delivery: (delivery || undefined) as never,
        street: v("street"),
        area: v("area"),
        state: abroad ? undefined : state,
        country: abroad ? v("country_name") : "Nigeria",
        landmark: v("landmark"),
        payment: payment as never,
        marketing: form.get("marketing") === "on",
        whatsapp_updates: form.get("whatsapp_updates") === "on",
      });
      if (res.ok) {
        window.location.assign(res.redirect);
        return;
      }
      setFormError(res.message);
      const fe = { ...(res.fieldErrors ?? {}) };
      if (fe.country) fe.country_name = fe.country;
      setErrors(fe);
      setBagChanged(!!res.bagChanged);
      const first = res.fieldErrors && Object.keys(res.fieldErrors)[0];
      if (first) document.getElementsByName(first === "country" ? "country_name" : first)[0]?.focus();
    });
  };

  const err = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <form action={submit} noValidate className="flex flex-col gap-0 px-4 pb-12 lg:flex-row lg:items-start lg:gap-24 lg:px-12 lg:pt-12 lg:pb-30">
      <div className="order-last flex min-w-0 flex-1 flex-col pt-6 lg:order-first lg:pt-0">
        <h1 className="text-[22px] font-light tracking-[0.03em] uppercase lg:text-[36px]">
          <span className="font-semibold">Checkout</span> | 4 steps
        </h1>
        {formError && (
          <div role="alert" className="mt-5 border border-berry bg-canvas p-4 text-[14px] text-berry">
            {formError} {bagChanged && <Link href="/bag" className="text-ink underline underline-offset-2">Review your bag</Link>}
          </div>
        )}

        <Step
          n="01"
          title="Contact"
          action={
            !signedIn && (
              <Link href="/account/sign-in?next=/checkout" className="text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
                Sign in<span className="max-lg:hidden"> instead</span>
              </Link>
            )
          }
        >
          <Field id="email" label="Email" error={errors.email}>
            <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" defaultValue={prefill.email ?? ""} className={field} {...err("email")} />
          </Field>
          <Field id="phone" label="Phone" error={errors.phone}>
            <div className="flex h-12 items-center border border-ink bg-canvas has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-caramel has-[input[aria-invalid]]:border-berry">
              <span className="flex h-full items-center border-r border-ink pr-3.5 pl-4 text-[14px]" aria-hidden>+234</span>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                required
                placeholder="Phone number"
                aria-label="Phone number, Nigeria +234"
                defaultValue={prefill.phone?.replace(/^\+234/, "0") ?? ""}
                className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-[14px] outline-none placeholder:text-soft"
                {...err("phone")}
              />
            </div>
          </Field>
          <label className="flex cursor-pointer items-center gap-3 text-[14px] lg:text-[15px]">
            <input type="checkbox" name="whatsapp_updates" defaultChecked className="peer sr-only" />
            <span aria-hidden className="size-[18px] shrink-0 border border-ink bg-canvas peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramel" />
            Send order updates on WhatsApp
          </label>
          <label className="flex cursor-pointer items-center gap-3 text-[13px] text-soft">
            <input type="checkbox" name="marketing" className="peer sr-only" />
            <span aria-hidden className="size-[18px] shrink-0 border border-ink bg-canvas peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramel" />
            Email me about new batches and restocks. Unsubscribe any time.
          </label>
        </Step>

        <Step n="02" title="Delivery address">
          <div className="flex gap-3 lg:gap-4">
            <Field id="first_name" label="First name" error={errors.first_name} className="flex-1">
              <input id="first_name" name="first_name" autoComplete="given-name" required placeholder="First name" defaultValue={prefill.first_name ?? ""} className={field} {...err("first_name")} />
            </Field>
            <Field id="last_name" label="Last name" error={errors.last_name} className="flex-1">
              <input id="last_name" name="last_name" autoComplete="family-name" required placeholder="Last name" defaultValue={prefill.last_name ?? ""} className={field} {...err("last_name")} />
            </Field>
          </div>
          <Field id="country" label="Country">
            <SelectBox id="country" value={abroad ? OTHER : "Nigeria"} onChange={(e) => setCountry(e.target.value === OTHER ? "" : "Nigeria")}>
              <option value="Nigeria">Nigeria</option>
              {worldwide && <option value={OTHER}>Another country</option>}
            </SelectBox>
          </Field>
          {abroad && (
            <Field id="country_name" label="Which country?" error={errors.country_name}>
              <input id="country_name" name="country_name" autoComplete="country-name" className={field} {...err("country_name")} />
            </Field>
          )}
          <Field id="street" label="Street address" error={errors.street}>
            <input id="street" name="street" autoComplete="address-line1" placeholder="House or flat, street" defaultValue={prefill.street ?? ""} className={field} {...err("street")} />
          </Field>
          <div className="flex gap-3 lg:gap-4">
            <Field id="area" label={abroad ? "City" : "Area"} error={errors.area} className="flex-1">
              <input
                id="area"
                name="area"
                autoComplete="address-level2"
                list={lagos ? "lagos-areas" : undefined}
                placeholder={lagos ? "Ikoyi" : ""}
                defaultValue={prefill.area ?? ""}
                className={field}
                {...err("area")}
              />
              {lagos && <datalist id="lagos-areas">{LAGOS_AREAS.map((a) => <option key={a} value={a} />)}</datalist>}
            </Field>
            {!abroad && (
              <Field id="state" label="State" error={errors.state} className="flex-1">
                <SelectBox id="state" name="state" value={state} onChange={(e) => setState(e.target.value)} {...err("state")}>
                  {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </SelectBox>
              </Field>
            )}
          </div>
          <Field id="landmark" label="Directions for the rider (optional)">
            <input id="landmark" name="landmark" placeholder="Landmark, gate colour, who to call" defaultValue={prefill.landmark ?? ""} className={field} />
          </Field>
        </Step>

        <Step n="03" title="Delivery">
          <div className="flex flex-col gap-4 lg:gap-5" role="radiogroup" aria-label="Delivery" aria-describedby={errors.delivery ? "delivery-error" : undefined}>
            {offered.map((m) => {
              const t = methodText(m, cutoff);
              const fee = m.fee_ngn ?? m.fee_from_ngn ?? 0;
              return (
                <Option
                  key={m.id}
                  name="delivery"
                  value={m.id}
                  checked={delivery === m.id}
                  onChange={() => setPicked(m.id)}
                  title={t.title}
                  detail={t.detail}
                  price={fee === 0 ? "Free" : `${m.fee_from_ngn ? "From " : ""}${naira(fee)}`}
                  priceClass={fee === 0 ? "text-caramel" : undefined}
                />
              );
            })}
          </div>
          {errors.delivery && <p id="delivery-error" role="alert" className="text-meta text-berry">{errors.delivery}</p>}
          {lagos && (nationwide || worldwide) && (
            <div className="flex flex-col gap-1.5 pt-1 text-[12px] lg:text-[13px]">
              <p className="font-medium">Delivering outside Lagos?</p>
              <p className="leading-normal text-soft">
                {nationwide && <>Nationwide in Nigeria is {naira(nationwide.fee_ngn ?? 0)}{nationwide.days ? ` and takes ${nationwide.days}` : ""}. </>}
                {worldwide && <>Outside Nigeria starts from {naira(worldwide.fee_from_ngn ?? worldwide.fee_ngn ?? 0)}{worldwide.days ? ` and takes ${worldwide.days}` : ""}. </>}
                These options appear when your address is outside Lagos.
              </p>
            </div>
          )}
        </Step>

        <Step n="04" title="Payment">
          <div className="flex flex-col gap-4 lg:gap-5" role="radiogroup" aria-label="Payment">
            {PAYMENTS.map((p) => (
              <Option key={p.id} name="payment" value={p.id} checked={payment === p.id} onChange={() => setPayment(p.id)} title={p.title} detail={p.detail(holdMinutes)} />
            ))}
          </div>
          <p className="text-[12px] text-soft lg:text-[13px]">You finish paying in a secure payment window. We never see or store your card number.</p>
        </Step>

        <div className="flex flex-col gap-3 pt-6 lg:gap-3.5 lg:pt-8">
          <button
            type="submit"
            disabled={pending || quoting || !delivery}
            className="flex h-[52px] w-full items-center justify-between bg-ink px-5 text-[13px] text-on-ink hover:bg-[#33332f] disabled:opacity-60 lg:px-8"
          >
            <span className="tabular font-semibold">{naira(quote.total)}</span>
            <span className="font-medium tracking-[0.08em] uppercase">{pending ? "Placing your order…" : "Pay now"}</span>
          </button>
          <p className="text-[12px] text-soft">
            By paying you agree to our <Link href="/terms" className="underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/returns" className="underline underline-offset-2">Returns policy</Link>.
          </p>
        </div>
      </div>

      <div className="order-first lg:sticky lg:top-8 lg:order-last lg:w-[440px] lg:shrink-0">
        <OrderSummaryClient
          quote={quote}
          lines={summaryLines}
          samplesLine={samplesLine}
          savingLabel={savingLabel}
          deliveryLabel={chosen ? methodText(chosen, cutoff).summary : null}
          busy={quoting}
        />
      </div>
    </form>
  );
}
