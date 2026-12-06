"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { IconSearch } from "@/components/ui/icons";
import { ProductPhoto } from "@/components/product/product-photo";
import {
  createStaffOrder,
  findCustomers,
  findProducts,
  quoteDraft,
  type CameBy,
  type CreateResult,
  type DraftQuote,
  type FoundCustomer,
  type ProductChoice,
} from "@/lib/actions/admin/new-order";
import { NIGERIAN_STATES } from "@/lib/domain/checkout";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export type MethodChoice = { id: "same-day" | "next-day" | "pickup" | "nationwide"; name: string; note: string | null; fee: number };
type Line = { variantId: string; qty: number; name: string; sizeMl: number | null; isSample: boolean; available: number; image: string | null; price: number };
type Pay = "link" | "transfer" | "paid";

const CAME: { id: CameBy; label: string }[] = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "phone", label: "Phone call" },
  { id: "in_person", label: "In person" },
  { id: "instagram", label: "Instagram" },
];
const CAME_SHORT: Record<CameBy, string> = { whatsapp: "by WhatsApp", phone: "by phone", in_person: "in person", instagram: "on Instagram" };
const PAYS: { id: Pay; label: string; note: string; button: string }[] = [
  { id: "link", label: "Send a payment link", note: "Card or transfer, sent by WhatsApp", button: "Create and send link" },
  { id: "transfer", label: "Bank transfer", note: "They send it, you confirm", button: "Create order" },
  { id: "paid", label: "Already paid", note: "Cash or card, in person", button: "Create as paid" },
];

const FIELD = "min-h-12 w-full border border-ink bg-canvas px-3.5 py-3 text-[15px] placeholder:text-soft";
const LABEL = "text-[13px] font-medium";
const SECTION = "flex flex-col border-t border-line pt-7 pb-8";

/** Lagos numbers show as their last four digits ("Phone ends 0417"). */
const last4 = (p: string | null) => (p ? p.replace(/\D/g, "").slice(-4) : null);

function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Radio({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-ink">
      {on && <span className="size-2.5 rounded-full bg-ink" />}
    </span>
  );
}

/** Admin · New order (Figma 425:417): customer, items, delivery, and how they'll pay. */
export function NewOrderForm({ methods, wrapFee, holdMinutes }: { methods: MethodChoice[]; wrapFee: number; holdMinutes: number }) {
  // Customer
  const [cq, setCq] = useState("");
  const [found, setFound] = useState<FoundCustomer[]>([]);
  const [customer, setCustomer] = useState<FoundCustomer | null>(null);
  const [fresh, setFresh] = useState(false);
  const [person, setPerson] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [cameBy, setCameBy] = useState<CameBy>("whatsapp");
  const debouncedCq = useDebounced(cq);

  // Items
  const [pq, setPq] = useState("");
  const [choices, setChoices] = useState<ProductChoice[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const debouncedPq = useDebounced(pq);

  // Delivery
  const [method, setMethod] = useState<MethodChoice["id"]>(methods[0]?.id ?? "same-day");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [state, setState] = useState<string>("Lagos");
  const [wrap, setWrap] = useState(false);
  const [message, setMessage] = useState("");

  // Pay and price
  const [pay, setPay] = useState<Pay>("link");
  const [quote, setQuote] = useState<DraftQuote | null>(null);
  const cartId = useRef<string | null>(null);
  const [quoting, startQuote] = useTransition();
  const [creating, startCreate] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Extract<CreateResult, { ok: true }> | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    if (customer || debouncedCq.trim().length < 2) return;
    findCustomers(debouncedCq).then((r) => live && setFound(r));
    return () => {
      live = false;
    };
  }, [debouncedCq, customer]);

  useEffect(() => {
    let live = true;
    if (debouncedPq.trim().length < 2) return;
    findProducts(debouncedPq).then((r) => live && setChoices(r));
    return () => {
      live = false;
    };
  }, [debouncedPq]);

  // Re-price on every change of items, delivery or gift wrap.
  const linesKey = JSON.stringify(lines.map((l) => [l.variantId, l.qty]));
  const debouncedMessage = useDebounced(message, 600);
  useEffect(() => {
    if (result) return;
    startQuote(async () => {
      const r = await quoteDraft({ cartId: cartId.current, lines: lines.map(({ variantId, qty }) => ({ variantId, qty })), method, wrap, message: debouncedMessage || undefined });
      if ("error" in r) setError(r.error);
      else {
        cartId.current = r.cartId;
        setQuote(r);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey, method, wrap, debouncedMessage, result]);

  const pick = (c: FoundCustomer) => {
    setCustomer(c);
    setFresh(false);
    setFound([]);
    setPerson({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone ?? "" });
    if (c.lastStreet && !street) {
      setStreet(c.lastStreet);
      setArea(c.lastArea ?? "");
      if (c.lastState && (NIGERIAN_STATES as readonly string[]).includes(c.lastState)) setState(c.lastState);
    }
  };

  const add = (c: ProductChoice) => {
    setLines((ls) => {
      const hit = ls.find((l) => l.variantId === c.variantId);
      if (hit) return ls.map((l) => (l === hit ? { ...l, qty: Math.min(l.qty + 1, c.available) } : l));
      return [...ls, { variantId: c.variantId, qty: 1, name: c.name, sizeMl: c.sizeMl, isSample: c.isSample, available: c.available, image: c.image, price: c.price }];
    });
    setPq("");
    setChoices([]);
  };
  const setQty = (id: string, qty: number) => setLines((ls) => (qty <= 0 ? ls.filter((l) => l.variantId !== id) : ls.map((l) => (l.variantId === id ? { ...l, qty: Math.min(qty, l.available, 20) } : l))));

  const priced = new Map((quote?.lines ?? []).map((l) => [l.variantId, l]));
  const m = methods.find((x) => x.id === method);
  const who = [person.firstName, person.lastName].filter(Boolean).join(" ");
  const showPerson = fresh || (customer && (!customer.phone || !customer.email));

  const create = () => {
    setError(null);
    startCreate(async () => {
      const r = await createStaffOrder({
        cartId: cartId.current,
        lines: lines.map(({ variantId, qty }) => ({ variantId, qty })),
        method,
        wrap,
        message: message || undefined,
        customer: { userId: customer?.userId ?? null, ...person },
        cameBy,
        street,
        area,
        state: state as (typeof NIGERIAN_STATES)[number],
        pay,
      });
      if (r.ok) setResult(r);
      else setError(r.message);
    });
  };

  const reset = () => {
    cartId.current = null;
    setResult(null);
    setQuote(null);
    setLines([]);
    setCustomer(null);
    setFresh(false);
    setPerson({ firstName: "", lastName: "", email: "", phone: "" });
    setCq("");
    setStreet("");
    setArea("");
    setWrap(false);
    setMessage("");
    setCopied(false);
  };

  return (
    <div className="mt-8 grid grid-cols-1 items-start gap-10 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-14">
      <div className="flex min-w-0 flex-col">
        {/* Customer */}
        <section className={SECTION} aria-labelledby="customer-title">
          <h2 id="customer-title" className="text-[18px]">Customer</h2>
          <div className="mt-4.5 flex min-h-12 items-center gap-2.5 border border-ink px-3.5">
            <IconSearch className="size-4.5 shrink-0" aria-hidden />
            <label htmlFor="customer-q" className="sr-only">Find a customer by name, phone or email</label>
            <input
              id="customer-q"
              value={cq}
              onChange={(e) => {
                setCq(e.target.value);
                setCustomer(null);
                if (e.target.value.trim().length < 2) setFound([]);
              }}
              placeholder="Name, phone or email"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-3 text-[15px] placeholder:text-soft focus:outline-none"
            />
          </div>

          {customer ? (
            <div className="flex items-center gap-3 border-b border-line py-3.5">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-[15px] font-medium">{who || customer.email}</p>
                <p className="text-[13px] text-soft">
                  {customer.phone ? `Phone ends ${last4(customer.phone)}, ` : `${customer.email}, `}
                  {customer.orders === 0 ? "no earlier orders" : `${customer.orders} earlier order${customer.orders === 1 ? "" : "s"}`}.
                  {customer.lastArea || customer.lastStreet ? ` Last delivery to ${customer.lastArea || customer.lastStreet}.` : ""}
                </p>
              </div>
              <button type="button" onClick={() => { setCustomer(null); setPerson({ firstName: "", lastName: "", email: "", phone: "" }); }} className="shrink-0 text-[13px] font-medium underline underline-offset-2">
                Change
              </button>
            </div>
          ) : (
            cq.trim().length >= 2 && !fresh && (
              <ul className="flex flex-col border-b border-line" aria-label="Customers found">
                {found.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => pick(c)} className="flex w-full flex-col gap-0.5 border-t border-line py-3 text-left first:border-t-0 hover:bg-panel">
                      <span className="text-[15px] font-medium">{[c.firstName, c.lastName].filter(Boolean).join(" ") || c.email}</span>
                      <span className="text-[13px] text-soft">
                        {c.phone ? `Phone ends ${last4(c.phone)} · ` : ""}{c.email} · {c.orders} order{c.orders === 1 ? "" : "s"}{c.userId ? "" : " as a guest"}
                      </span>
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={() => { setFresh(true); setPerson({ firstName: "", lastName: "", email: cq.includes("@") ? cq.trim() : "", phone: /\d{6,}/.test(cq) ? cq.trim() : "" }); }} className="w-full border-t border-line py-3 text-left text-[13px] font-medium underline underline-offset-2 first:border-t-0">
                    {found.length ? "Someone else: add a new customer" : "No one found: add a new customer"}
                  </button>
                </li>
              </ul>
            )
          )}

          {showPerson && (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fresh && (
                <>
                  <label className="flex flex-col gap-2"><span className={LABEL}>First name</span><input className={FIELD} value={person.firstName} onChange={(e) => setPerson({ ...person, firstName: e.target.value })} autoComplete="off" /></label>
                  <label className="flex flex-col gap-2"><span className={LABEL}>Last name</span><input className={FIELD} value={person.lastName} onChange={(e) => setPerson({ ...person, lastName: e.target.value })} autoComplete="off" /></label>
                </>
              )}
              {(fresh || !customer?.phone) && (
                <label className="flex flex-col gap-2"><span className={LABEL}>Phone</span><input className={FIELD} type="tel" value={person.phone} onChange={(e) => setPerson({ ...person, phone: e.target.value })} placeholder="0803 000 0000" autoComplete="off" /></label>
              )}
              {(fresh || !customer?.email) && (
                <label className="flex flex-col gap-2"><span className={LABEL}>Email, for the receipt</span><input className={FIELD} type="email" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} autoComplete="off" /></label>
              )}
            </div>
          )}

          <fieldset className="mt-4.5">
            <legend className={LABEL}>Came in by</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {CAME.map((c) => (
                <label key={c.id} className={cn("flex h-10 cursor-pointer items-center border px-4 text-[14px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-caramel", cameBy === c.id ? "border-ink bg-ink font-medium text-on-ink" : "border-ink")}>
                  <input type="radio" name="came" value={c.id} checked={cameBy === c.id} onChange={() => setCameBy(c.id)} className="sr-only" />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        {/* Items */}
        <section className={SECTION} aria-labelledby="items-title">
          <h2 id="items-title" className="text-[18px]">Items</h2>
          <p className="mt-1 text-[13px] text-soft">Stock is checked as you add and held once the order is created.</p>
          <div className="relative mt-4.5">
            <div className="flex min-h-12 items-center gap-2.5 border border-ink px-3.5">
              <IconSearch className="size-4.5 shrink-0" aria-hidden />
              <label htmlFor="product-q" className="sr-only">Add a product by name or brand</label>
              <input
                id="product-q"
                value={pq}
                onChange={(e) => {
                  setPq(e.target.value);
                  if (e.target.value.trim().length < 2) setChoices([]);
                }}
                placeholder="Add a product by name or brand"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-3 text-[15px] placeholder:text-soft focus:outline-none"
              />
            </div>
            {pq.trim().length >= 2 && (
              <ul className="flex max-h-90 flex-col overflow-y-auto border border-t-0 border-line" aria-label="Products found">
                {choices.length === 0 && <li className="px-3.5 py-3 text-[13px] text-soft">Nothing in stock matches “{pq.trim()}”.</li>}
                {choices.map((c) => (
                  <li key={c.variantId}>
                    <button type="button" onClick={() => add(c)} className="flex w-full items-center gap-3 border-t border-line px-3.5 py-2.5 text-left first:border-t-0 hover:bg-panel">
                      <span className="relative size-10 shrink-0 bg-panel">{c.image && <ProductPhoto src={c.image} alt="" fill sizes="40px" className={c.image.startsWith("http") ? "object-contain p-1" : "object-cover"} />}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[14px]">{c.name}</span>
                        <span className="text-[12px] text-soft">{sizeLabel(c.sizeMl, c.isSample)}, {c.available} in stock</span>
                      </span>
                      <span className="shrink-0 text-[14px] font-medium tabular-nums">{naira(c.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="h-1.5" />
          <ul className="flex flex-col">
            {lines.map((l) => {
              const q = priced.get(l.variantId);
              const low = l.available - l.qty < 3;
              return (
                <li key={l.variantId} className="flex flex-wrap items-center gap-3.5 border-b border-line py-3.5 sm:flex-nowrap">
                  <span className="relative size-13 shrink-0 bg-panel">{l.image && <ProductPhoto src={l.image} alt="" fill sizes="52px" className={l.image.startsWith("http") ? "object-contain p-1" : "object-cover"} />}</span>
                  <div className="flex min-w-0 flex-1 basis-[calc(100%-66px)] flex-col gap-0.75 sm:basis-0">
                    <p className="text-[15px]">{l.name}</p>
                    <p className={cn("text-[12px]", low ? "font-medium text-berry" : "text-soft")}>
                      {sizeLabel(l.sizeMl, l.isSample)}, {low ? `${l.available} left` : `${l.available} in stock`}
                    </p>
                  </div>
                  <div className="ml-auto flex items-center gap-3.5">
                    <div className="flex items-center border border-ink">
                      <button type="button" onClick={() => setQty(l.variantId, l.qty - 1)} className="grid size-10 place-items-center" aria-label={l.qty === 1 ? `Remove ${l.name}` : `One fewer ${l.name}`}>
                        <Minus className="size-4.5" strokeWidth={1.5} aria-hidden />
                      </button>
                      <span className="grid h-10 w-9 place-items-center text-[15px] font-medium tabular-nums" aria-label={`Quantity ${l.qty}`}>{l.qty}</span>
                      <button type="button" onClick={() => setQty(l.variantId, l.qty + 1)} disabled={l.qty >= l.available} className="grid size-10 place-items-center disabled:opacity-30" aria-label={`One more ${l.name}`}>
                        <Plus className="size-4.5" strokeWidth={1.5} aria-hidden />
                      </button>
                    </div>
                    <p className="w-24 text-right text-[15px] font-medium tabular-nums">{naira(q?.lineTotal ?? l.price * l.qty)}</p>
                  </div>
                </li>
              );
            })}
            {quote?.sample && (
              <li className="flex items-center gap-3.5 py-3.5">
                <span className="hidden w-13 shrink-0 sm:block" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.75">
                  <p className="text-[15px]">Free 2 ml sample</p>
                  <p className="text-[12px] text-soft">{quote.sample.name}, added because the order has one of our own perfumes</p>
                </div>
                <p className="w-24 shrink-0 text-right text-[15px] font-medium text-soft">Free</p>
              </li>
            )}
          </ul>
          {lines.length === 0 && <p className="py-3.5 text-[13px] text-soft">No items yet.</p>}
          {quote?.problems.map((p) => <p key={p} className="mt-2 text-[13px] font-medium text-berry">{p}</p>)}
        </section>

        {/* Delivery */}
        <section className={SECTION} aria-labelledby="delivery-title">
          <h2 id="delivery-title" className="text-[18px]">Delivery</h2>
          <div className="mt-4.5 flex flex-col" role="radiogroup" aria-labelledby="delivery-title">
            {methods.map((x) => (
              <label key={x.id} className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-line py-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-caramel">
                <input type="radio" name="method" value={x.id} checked={method === x.id} onChange={() => setMethod(x.id)} className="sr-only" />
                <Radio on={method === x.id} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn("text-[15px]", method === x.id && "font-medium")}>{x.name}</span>
                  {x.note && <span className="text-[12px] text-soft">{x.note}</span>}
                </span>
                <span className="shrink-0 text-[14px] tabular-nums">{x.fee ? naira(x.fee) : "Free"}</span>
              </label>
            ))}
          </div>
          {method !== "pickup" && (
            <div className="mt-4.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2"><span className={LABEL}>Street</span><input className={FIELD} value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="off" /></label>
              <label className="flex flex-col gap-2"><span className={LABEL}>Area</span><input className={FIELD} value={area} onChange={(e) => setArea(e.target.value)} autoComplete="off" /></label>
              {method === "nationwide" && (
                <label className="flex flex-col gap-2"><span className={LABEL}>State</span>
                  <select className={FIELD} value={state} onChange={(e) => setState(e.target.value)}>
                    {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}
          <label className="mt-3.5 flex cursor-pointer items-center gap-3 pt-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-caramel">
            <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} className="sr-only" />
            <span aria-hidden className="grid size-5 shrink-0 place-items-center border-[1.5px] border-ink">{wrap && <span className="size-2.5 bg-ink" />}</span>
            <span className="flex-1 text-[15px]">Gift wrap and a note</span>
            <span className="text-[14px] text-soft tabular-nums">{naira(wrapFee)}</span>
          </label>
          {wrap && (
            <label className="mt-3 flex flex-col gap-2">
              <span className={LABEL}>Note in the box (optional)</span>
              <textarea className={cn(FIELD, "min-h-24")} maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
          )}
        </section>
      </div>

      {/* Summary */}
      <aside className="flex flex-col bg-panel p-6 xl:sticky xl:top-6" aria-label="Order summary">
        {result ? (
          <div className="flex flex-col" aria-live="polite">
            <p className="text-[22px] font-light">{result.number}</p>
            <p className="mt-1 text-[13px] text-soft">
              {result.paid ? "Paid and in the packing queue." : result.pay === "transfer" ? "Waiting for their transfer. Mark it paid on the order when it lands." : `Waiting for payment, held for ${holdMinutes} minutes.`}
            </p>
            <p className="mt-4.5 flex justify-between border-t border-ink pt-3.5 text-[15px] font-medium"><span>Total</span><span className="text-[18px] tabular-nums">{naira(result.total)}</span></p>
            {result.pay === "link" && (
              <>
                <label htmlFor="pay-link" className="mt-5 text-[13px] font-medium">Payment link</label>
                <div className="mt-2 flex">
                  <input id="pay-link" readOnly value={result.link} className="min-h-11 min-w-0 flex-1 border border-ink bg-canvas px-3 text-[13px]" onFocus={(e) => e.currentTarget.select()} />
                  <button
                    type="button"
                    className="shrink-0 border border-l-0 border-ink px-4 text-[12px] font-medium tracking-[0.08em] uppercase"
                    onClick={() => navigator.clipboard?.writeText(result.link).then(() => setCopied(true))}
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                {result.whatsapp && (
                  <a href={result.whatsapp} target="_blank" rel="noreferrer" className="mt-4 flex h-13 items-center justify-center bg-ink px-5 text-[13px] font-medium tracking-[0.08em] text-on-ink uppercase hover:bg-[#33332f]">
                    Send on WhatsApp
                  </a>
                )}
                <p className="mt-2.5 text-[12px] text-soft">
                  {result.emailed ? "The link is in their email too." : "Sample address: no email goes out."} WhatsApp opens with the message written; press send.
                </p>
              </>
            )}
            <Link href={`/admin/orders/${result.number}`} className="mt-5 flex h-13 items-center justify-center border border-ink px-5 text-[13px] font-medium tracking-[0.08em] uppercase hover:bg-canvas">
              Open the order
            </Link>
            <button type="button" onClick={reset} className="mt-4 self-start text-[13px] font-medium underline underline-offset-2">Take another order</button>
          </div>
        ) : (
          <>
            <p className="text-[22px] font-light">{lines.length ? "New order" : "Nothing added yet"}</p>
            <p className="mt-1 text-[13px] text-soft">{who ? `${who}, ${CAME_SHORT[cameBy]}` : `No customer yet, ${CAME_SHORT[cameBy]}`}</p>
            <div className={cn("mt-4.5 flex flex-col transition-opacity", quoting && "opacity-60")}>
              {(quote?.lines ?? []).map((l) => (
                <p key={l.variantId} className="flex justify-between gap-4 py-2 text-[13px]">
                  <span className="text-soft">{l.qty > 1 ? `${l.qty} × ` : ""}{l.name}, {sizeLabel(l.sizeMl)}</span>
                  <span className="shrink-0 tabular-nums">{naira(l.lineTotal)}</span>
                </p>
              ))}
              {quote?.sample && <p className="flex justify-between gap-4 py-2 text-[13px]"><span className="text-soft">Free 2 ml sample</span><span>Free</span></p>}
              {lines.length > 0 && (
                <p className="flex justify-between gap-4 py-2 text-[13px]">
                  <span className="text-soft">{method === "pickup" ? "Collect from the atelier" : `${m?.name.replace(" in Lagos", "") ?? "Delivery"} delivery`}</span>
                  <span className="shrink-0 tabular-nums">{quote?.deliveryFee ? naira(quote.deliveryFee) : "Free"}</span>
                </p>
              )}
              {(quote?.giftWrap ?? 0) > 0 && <p className="flex justify-between gap-4 py-2 text-[13px]"><span className="text-soft">Gift wrap</span><span className="tabular-nums">{naira(quote!.giftWrap)}</span></p>}
              <p className="flex items-baseline justify-between border-t border-ink pt-3.5 pb-2 font-medium">
                <span className="text-[15px]">Total</span>
                <span className="text-[18px] tabular-nums">{naira(quote?.total ?? 0)}</span>
              </p>
            </div>

            <fieldset className="mt-5">
              <legend className="text-[13px] font-medium">How they’ll pay</legend>
              <div className="mt-1 flex flex-col">
                {PAYS.map((p) => (
                  <label key={p.id} className="flex min-h-12 cursor-pointer items-center gap-3 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-caramel">
                    <input type="radio" name="pay" value={p.id} checked={pay === p.id} onChange={() => setPay(p.id)} className="sr-only" />
                    <Radio on={pay === p.id} />
                    <span className="flex flex-col gap-0.5">
                      <span className={cn("text-[14px]", pay === p.id && "font-medium")}>{p.label}</span>
                      <span className="text-[12px] text-soft">{p.note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              type="button"
              onClick={create}
              disabled={creating || quoting || !lines.length || !!quote?.problems.length}
              className="mt-4.5 flex h-13 w-full items-center justify-center bg-ink px-5 text-[13px] font-medium tracking-[0.08em] text-on-ink uppercase hover:bg-[#33332f] disabled:opacity-50"
            >
              {creating ? "Creating…" : PAYS.find((p) => p.id === pay)!.button}
            </button>
            <p aria-live="polite" className="mt-2.5 text-[13px] font-medium text-berry empty:hidden">{error ?? ""}</p>
            <p className="mt-2.5 text-[12px] text-soft">
              {pay === "paid" ? "It goes straight into the packing queue." : `Stock is held for ${holdMinutes} minutes while they pay, the same as a shop order waiting for a transfer.`}
            </p>
          </>
        )}
      </aside>
    </div>
  );
}
