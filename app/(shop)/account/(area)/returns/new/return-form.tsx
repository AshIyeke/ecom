"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { requestReturn, type ReturnFormState } from "@/lib/actions/returns";
import { FAULT_KINDS, KIND_LABEL, PHOTO_KINDS, refundFor, type ReturnKind } from "@/lib/domain/returns";
import { naira } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ReturnLine = {
  id: string;
  name: string;
  /** "LEATHER ATLAS" / "KAYALI" in SemiBold, then the rest ("| 50 ML"). */
  bold: string;
  light: string;
  sizeMl: number | null;
  qty: number;
  lineTotal: number;
  image: string | null;
  parentId: null;
  isFreeSample: false;
};

/** Shrinks a photo to 1600 px JPEG in the browser so uploads stay small. */
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

const eyebrow = "text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
const errorText = "text-[13px] text-berry";

function Photo({ src, className }: { src: string | null; className: string }) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className={cn("absolute inset-0 size-full", src.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply")} />}
    </div>
  );
}

/** A bordered radio card (Figma "Option"): 1.5 px ink when picked, 1 px otherwise. */
function Option({ name, value, checked, onChange, title, note, aside, invalid }: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: React.ReactNode;
  note?: React.ReactNode;
  aside?: React.ReactNode;
  invalid?: boolean;
}) {
  return (
    <label className={cn("flex min-w-0 flex-1 cursor-pointer items-start gap-3.5 bg-canvas p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-caramel", checked ? "outline-[1.5px] -outline-offset-[1.5px] outline-ink" : cn("border", invalid ? "border-berry" : "border-ink"))}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="peer sr-only" />
      <span aria-hidden className={cn("mt-px size-[18px] shrink-0 rounded-full border-ink bg-canvas", checked ? "border-[6px]" : "border")} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[15px] font-medium">{title}</span>
        {note && <span className="text-[13px] text-soft">{note}</span>}
      </span>
      {aside && <span className="shrink-0 text-[15px]">{aside}</span>}
    </label>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-[18px] border-b border-line py-8">
      <legend className="contents">
        <span className="flex items-baseline gap-3">
          <span className="text-[14px] text-caramel">{n}</span>
          <span className="text-[22px] font-light uppercase">{title}</span>
        </span>
      </legend>
      {children}
    </fieldset>
  );
}

/** Start a return (Figma 216:613 / 217:628): four steps on the left, the return summary with Send on the right. */
export function ReturnForm({ orderNumber, lines, kinds, methods, atelierAddress, dropOffDays, refundDays, paidWith }: {
  orderNumber: string;
  lines: ReturnLine[];
  kinds: ReturnKind[];
  methods: { id: "atelier" | "rider_pickup"; fee_ngn: number }[];
  atelierAddress: string;
  dropOffDays: number;
  refundDays: number;
  paidWith: string | null;
}) {
  const [state, action, pending] = useActionState<ReturnFormState, FormData>(requestReturn, { status: "idle" });
  const fe = state.fieldErrors ?? {};
  const [picked, setPicked] = useState<Record<string, number>>(() => (lines.length === 1 ? { [lines[0].id]: lines[0].qty } : {}));
  const [kind, setKind] = useState<ReturnKind | "">(kinds.includes("change_of_mind") ? "change_of_mind" : "");
  const [condition, setCondition] = useState("unopened");
  const [method, setMethod] = useState<"atelier" | "rider_pickup">("atelier");
  const [refundTo, setRefundTo] = useState("original_method");
  const [photos, setPhotos] = useState<File[]>([]);

  const fault = kind !== "" && FAULT_KINDS.includes(kind);
  const needsPhotos = kind !== "" && PHOTO_KINDS.includes(kind);
  const fee = fault ? 0 : (methods.find((m) => m.id === method)?.fee_ngn ?? 0);
  const itemsTotal = useMemo(() => refundFor(lines, Object.entries(picked).map(([lineId, qty]) => ({ lineId, qty })), 0), [lines, picked]);
  const estimate = Math.max(0, itemsTotal - fee);
  const chosen = lines.filter((l) => picked[l.id] != null);
  const short = atelierAddress.split(",").slice(0, 2).join(",").trim();

  const onPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    setPhotos(await Promise.all(files.map(shrink)));
  };

  const submit = (form: FormData) => {
    form.delete("photos");
    for (const p of photos) form.append("photos", p);
    action(form);
  };

  return (
    <form action={submit} noValidate className="flex flex-col gap-0 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
      <input type="hidden" name="order" value={orderNumber} />
      <div className="flex min-w-0 flex-col lg:max-w-146 lg:flex-1 [&>fieldset:first-child]:pt-6 lg:[&>fieldset:first-child]:pt-0">
        <Step n="01" title="Choose items">
          {lines.map((l) => {
            const on = picked[l.id] != null;
            return (
              <div key={l.id} className={cn("flex items-center gap-4 p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-caramel", on ? "outline-[1.5px] -outline-offset-[1.5px] outline-ink" : cn("border", fe.lines ? "border-berry" : "border-ink"))}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4">
                  <input
                    type="checkbox"
                    name="line"
                    value={l.id}
                    checked={on}
                    onChange={(e) =>
                      setPicked((p) => {
                        const n = { ...p };
                        if (e.target.checked) n[l.id] = l.qty;
                        else delete n[l.id];
                        return n;
                      })
                    }
                    className="size-[18px] shrink-0 cursor-pointer appearance-none border border-ink bg-canvas checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22><path d=%22M3.5 8.5l3 3 6-7%22 stroke=%22%23FFFEFC%22 stroke-width=%221.6%22/></svg>')] checked:bg-center checked:bg-no-repeat focus-visible:outline-none"
                  />
                  <Photo src={l.image} className="h-20 w-16" />
                  <span className="flex min-w-0 flex-col gap-1 text-[13px]">
                    <span className="font-light tracking-[0.03em] uppercase">
                      <span className="font-semibold">{l.bold}</span>
                      {l.light}
                    </span>
                    <span className="text-soft">Qty {l.qty} · {naira(l.lineTotal)}</span>
                  </span>
                </label>
                {l.qty > 1 && on && (
                  <select
                    name={`qty_${l.id}`}
                    aria-label={`How many of ${l.name}`}
                    value={picked[l.id]}
                    onChange={(e) => setPicked((p) => ({ ...p, [l.id]: Number(e.target.value) }))}
                    className="h-10 border border-ink bg-canvas px-2 text-[14px]"
                  >
                    {Array.from({ length: l.qty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                )}
              </div>
            );
          })}
          {fe.lines && <p className={errorText}>{fe.lines}</p>}
          <p className={eyebrow}>Is the bottle still sealed?</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Option name="condition" value="unopened" checked={condition === "unopened"} onChange={() => setCondition("unopened")} title="Unopened, seal intact" note="Cellophane and cap seal untouched" />
            <Option name="condition" value="opened" checked={condition === "opened"} onChange={() => setCondition("opened")} title="Opened" note="Only if it arrived faulty or leaking" />
          </div>
          {fe.condition && <p className={errorText}>{fe.condition}</p>}
        </Step>

        <Step n="02" title="Why is it coming back?">
          <div className="flex flex-col gap-2.5">
            {kinds.map((k) => (
              <Option key={k} name="kind" value={k} checked={kind === k} onChange={() => { setKind(k); if (k === "change_of_mind") setCondition("unopened"); }} title={KIND_LABEL[k]} invalid={!!fe.kind} />
            ))}
          </div>
          {fe.kind && <p className={errorText}>{fe.kind}</p>}
          {!kinds.includes("change_of_mind") && <p className="text-[13px] text-soft">The change-of-mind window has closed, but we&rsquo;ll still put right anything that arrived wrong.</p>}
          <label htmlFor="detail" className={eyebrow}>Anything we should know? (optional)</label>
          <textarea
            id="detail"
            name="detail"
            maxLength={1000}
            rows={3}
            placeholder={fault ? "What happened, and what the box looked like when it arrived" : "A few words help us get it right"}
            aria-invalid={!!fe.detail || undefined}
            className="min-h-24 w-full resize-y border border-ink bg-canvas px-4 py-3.5 text-[14px] placeholder:text-soft aria-[invalid=true]:border-berry"
          />
          {fe.detail && <p className={errorText}>{fe.detail}</p>}
          {(needsPhotos || kind === "wrong_item") && (
            <div className="flex flex-col gap-2">
              <label htmlFor="photos" className={eyebrow}>Photos{needsPhotos ? "" : " (optional)"}</label>
              <input
                id="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={onPhotos}
                aria-invalid={!!fe.photos || undefined}
                aria-describedby="photos-hint"
                className="block w-full text-[14px] file:mr-4 file:h-11 file:cursor-pointer file:border file:border-ink file:bg-canvas file:px-4 file:text-btn-sm"
              />
              {fe.photos && <p className={errorText}>{fe.photos}</p>}
              <p id="photos-hint" className="text-[13px] text-soft">Up to 3: the bottle, the seal and the box.{photos.length ? ` ${photos.length} ready.` : ""}</p>
            </div>
          )}
        </Step>

        <Step n="03" title="How it comes back">
          {methods.map((m) => {
            const free = fault || m.fee_ngn === 0;
            return (
              <Option
                key={m.id}
                name="method"
                value={m.id}
                checked={method === m.id}
                onChange={() => setMethod(m.id)}
                title={m.id === "atelier" ? "Drop it at the atelier" : "Rider pickup in Lagos"}
                note={m.id === "atelier" ? `${short}. Bring the bottle in its box within ${dropOffDays} days.` : "We collect it from your address."}
                aside={<span className={free ? "text-caramel" : ""}>{free ? "Free" : naira(m.fee_ngn)}</span>}
              />
            );
          })}
          {fe.method && <p className={errorText}>{fe.method}</p>}
        </Step>

        <Step n="04" title="Refund to">
          <Option name="refundTo" value="original_method" checked={refundTo === "original_method"} onChange={() => setRefundTo("original_method")} title={paidWith === "card" ? "Your card" : "The way you paid"} note={`${paidWith === "card" ? "The card you paid with" : "Back to your account"}, once we have checked the bottle.`} />
          <Option name="refundTo" value="store_credit" checked={refundTo === "store_credit"} onChange={() => setRefundTo("store_credit")} title="Store credit" note="A code by email as soon as we check it. Spend it on anything in the store." />
          {fe.refundTo && <p className={errorText}>{fe.refundTo}</p>}
        </Step>
      </div>

      <aside aria-label="Return summary" className="-mx-4 flex flex-col gap-5 bg-panel px-4 py-7 lg:sticky lg:top-24 lg:mx-0 lg:w-100 lg:shrink-0 lg:p-8">
        <h2 className="text-[20px] font-light uppercase lg:text-[22px]">Return summary</h2>
        {chosen.length > 0 && (
          <ul className="flex flex-col gap-3 max-lg:hidden">
            {chosen.map((l) => (
              <li key={l.id} className="flex items-center gap-3.5 border-b border-line pb-5">
                <Photo src={l.image} className="h-[70px] w-14" />
                <div className="flex min-w-0 flex-col gap-1 text-[12px]">
                  <p className="font-light tracking-[0.03em] uppercase"><span className="font-semibold">{l.bold}</span>{l.light}</p>
                  <p className="text-soft">{[condition === "unopened" ? "Unopened" : "Opened", kind ? KIND_LABEL[kind] : null].filter(Boolean).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <dl className="flex flex-col gap-3 text-[14px]">
          {chosen.length === 0 ? (
            <div className="flex justify-between gap-4 text-soft"><dt>Items</dt><dd>None chosen yet</dd></div>
          ) : (
            <>
              <div className="flex justify-between gap-4 max-lg:hidden"><dt>{chosen.length === 1 ? "Item" : `${chosen.length} items`}</dt><dd className="tabular">{naira(itemsTotal)}</dd></div>
              {chosen.map((l) => (
                <div key={l.id} className="flex justify-between gap-4 lg:hidden"><dt className="min-w-0">{l.name}</dt><dd className="tabular shrink-0">{naira(Math.round((l.lineTotal * picked[l.id]) / l.qty))}</dd></div>
              ))}
            </>
          )}
          <div className="flex justify-between gap-4 max-lg:hidden"><dt>Return method</dt><dd>{method === "atelier" ? "Atelier drop-off" : "Rider pickup"}</dd></div>
          <div className="flex justify-between gap-4">
            <dt><span className="max-lg:hidden">Return fee</span><span className="lg:hidden">{method === "atelier" ? "Atelier drop-off" : "Rider pickup"}</span></dt>
            <dd className={cn("tabular", fee === 0 && "text-caramel")}>{fee === 0 ? "Free" : `−${naira(fee)}`}</dd>
          </div>
          <div className="flex items-end justify-between border-t border-ink pt-4">
            <dt className="text-[15px] font-medium tracking-[0.04em] uppercase">Refund</dt>
            <dd className="tabular text-[22px]">{naira(estimate)}</dd>
          </div>
        </dl>
        <p className="text-[13px] text-soft">Delivery fees are not refunded. We refund within {refundDays} working days of checking the bottle.</p>
        {state.status === "error" && state.message && <p role="alert" className={errorText}>{state.message}</p>}
        <button type="submit" disabled={pending} className="flex h-[52px] w-full items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60">
          {pending ? "Sending…" : "Send return request"}
        </button>
        <p className="flex flex-wrap items-baseline gap-2 text-[14px] max-lg:hidden">
          Not sure?
          <Link href={`/contact?order=${orderNumber}`} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft">Message us</Link>
        </p>
      </aside>
      <p className="flex flex-wrap items-baseline gap-2 pt-7 text-[14px] lg:hidden">
        Not sure?
        <Link href={`/contact?order=${orderNumber}`} className="text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">Message us</Link>
      </p>
    </form>
  );
}
