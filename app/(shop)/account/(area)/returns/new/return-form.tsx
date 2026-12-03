"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { requestReturn, type ReturnFormState } from "@/lib/actions/returns";
import { FAULT_KINDS, KIND_LABEL, PHOTO_KINDS, refundFor, type ReturnKind } from "@/lib/domain/returns";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Label } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { naira, sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

type Line = { id: string; name: string; sizeMl: number | null; qty: number; lineTotal: number; parentId: null; isFreeSample: false };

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

function Choice({ name, value, checked, onChange, title, note, invalid }: { name: string; value: string; checked: boolean; onChange: () => void; title: React.ReactNode; note?: React.ReactNode; invalid?: boolean }) {
  return (
    <label className={cn("relative flex cursor-pointer flex-col gap-1 border px-4 py-3 transition-colors", checked ? "border-ink" : invalid ? "border-berry" : "border-line hover:border-soft")}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      <span className="text-body">{title}</span>
      {note && <span className="text-meta font-normal text-soft">{note}</span>}
      {checked && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-ink" />}
    </label>
  );
}

export function ReturnForm({ orderNumber, lines, kinds, methods, atelierAddress, dropOffDays }: {
  orderNumber: string;
  lines: Line[];
  kinds: ReturnKind[];
  methods: { id: "atelier" | "rider_pickup"; fee_ngn: number }[];
  atelierAddress: string;
  dropOffDays: number;
}) {
  const [state, action, pending] = useActionState<ReturnFormState, FormData>(requestReturn, { status: "idle" });
  const fe = state.fieldErrors ?? {};
  const [picked, setPicked] = useState<Record<string, number>>(() => (lines.length === 1 ? { [lines[0].id]: lines[0].qty } : {}));
  const [kind, setKind] = useState<ReturnKind | "">("");
  const [condition, setCondition] = useState("unopened");
  const [method, setMethod] = useState<"atelier" | "rider_pickup">("atelier");
  const [refundTo, setRefundTo] = useState("original_method");
  const [photos, setPhotos] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const fault = kind !== "" && FAULT_KINDS.includes(kind);
  const needsPhotos = kind !== "" && PHOTO_KINDS.includes(kind);
  const fee = fault ? 0 : (methods.find((m) => m.id === method)?.fee_ngn ?? 0);
  const estimate = useMemo(
    () => refundFor(lines, Object.entries(picked).map(([lineId, qty]) => ({ lineId, qty })), fee),
    [lines, picked, fee],
  );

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
    <form action={submit} className="mt-8 flex max-w-2xl flex-col gap-10" noValidate>
      <input type="hidden" name="order" value={orderNumber} />

      <fieldset>
        <legend className="text-body font-medium">What&rsquo;s coming back?</legend>
        <div className="mt-3 flex flex-col gap-2">
          {lines.map((l) => {
            const on = picked[l.id] != null;
            return (
              <div key={l.id} className={cn("flex items-center gap-4 border px-4 py-3", on ? "border-ink" : fe.lines ? "border-berry" : "border-line")}>
                <label className="flex flex-1 cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="line"
                    value={l.id}
                    checked={on}
                    onChange={(e) => setPicked((p) => {
                      const n = { ...p };
                      if (e.target.checked) n[l.id] = l.qty;
                      else delete n[l.id];
                      return n;
                    })}
                    className="mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none border border-ink bg-canvas checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22><path d=%22M3.5 8.5l3 3 6-7%22 stroke=%22%23FFFEFC%22 stroke-width=%221.6%22/></svg>')] checked:bg-center checked:bg-no-repeat"
                  />
                  <span className="text-body">
                    {l.name}
                    {l.sizeMl ? <span className="block text-meta font-normal text-soft">{sizeLabel(l.sizeMl)}</span> : null}
                  </span>
                </label>
                {l.qty > 1 && on && (
                  <select
                    name={`qty_${l.id}`}
                    aria-label={`How many of ${l.name}`}
                    value={picked[l.id]}
                    onChange={(e) => setPicked((p) => ({ ...p, [l.id]: Number(e.target.value) }))}
                    className="h-10 border border-line bg-canvas px-2 text-body"
                  >
                    {Array.from({ length: l.qty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                )}
                <span className="tabular text-body font-semibold">{naira(l.lineTotal)}</span>
              </div>
            );
          })}
        </div>
        <FieldError>{fe.lines}</FieldError>
      </fieldset>

      <fieldset>
        <legend className="text-body font-medium">Why?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {kinds.map((k) => (
            <Choice key={k} name="kind" value={k} checked={kind === k} onChange={() => { setKind(k); if (k === "change_of_mind") setCondition("unopened"); }} title={KIND_LABEL[k]} invalid={!!fe.kind} />
          ))}
        </div>
        <FieldError>{fe.kind}</FieldError>
        {!kinds.includes("change_of_mind") && <FieldHint>The change-of-mind window has closed, but we&rsquo;ll still put right anything that arrived wrong.</FieldHint>}
      </fieldset>

      <fieldset>
        <legend className="text-body font-medium">Is the bottle still sealed?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Choice name="condition" value="unopened" checked={condition === "unopened"} onChange={() => setCondition("unopened")} title="Yes, sealed" />
          <Choice name="condition" value="opened" checked={condition === "opened"} onChange={() => setCondition("opened")} title="Opened" />
          <Choice name="condition" value="damaged" checked={condition === "damaged"} onChange={() => setCondition("damaged")} title="Damaged" />
        </div>
        <FieldError>{fe.condition}</FieldError>
      </fieldset>

      <div>
        <Label htmlFor="detail">Anything we should know? <span className="text-soft">(optional)</span></Label>
        <Textarea id="detail" name="detail" maxLength={1000} placeholder={fault ? "What happened, and what the box looked like when it arrived." : ""} aria-invalid={!!fe.detail || undefined} />
        <FieldError>{fe.detail}</FieldError>
      </div>

      {(needsPhotos || kind === "wrong_item") && (
        <div>
          <Label htmlFor="photos">Photos {needsPhotos ? "" : <span className="text-soft">(optional)</span>}</Label>
          <input
            ref={fileInput}
            id="photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={onPhotos}
            aria-invalid={!!fe.photos || undefined}
            aria-describedby="photos-hint"
            className="block w-full text-body file:mr-4 file:h-11 file:cursor-pointer file:border file:border-ink file:bg-canvas file:px-4 file:text-btn-sm"
          />
          <FieldError>{fe.photos}</FieldError>
          <FieldHint id="photos-hint">Up to 3: the bottle, the seal and the box.{photos.length ? ` ${photos.length} ready.` : ""}</FieldHint>
        </div>
      )}

      <fieldset>
        <legend className="text-body font-medium">How does it come back?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {methods.map((m) => (
            <Choice
              key={m.id}
              name="method"
              value={m.id}
              checked={method === m.id}
              onChange={() => setMethod(m.id)}
              title={m.id === "atelier" ? "Drop it at the atelier" : "A rider collects it"}
              note={m.id === "atelier" ? `Free, within ${dropOffDays} days. ${atelierAddress}` : fault || m.fee_ngn === 0 ? "Free" : `${naira(m.fee_ngn)}, taken off the refund`}
            />
          ))}
        </div>
        <FieldError>{fe.method}</FieldError>
      </fieldset>

      <fieldset>
        <legend className="text-body font-medium">Where should the money go?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Choice name="refundTo" value="original_method" checked={refundTo === "original_method"} onChange={() => setRefundTo("original_method")} title="Back the way I paid" note="Up to 5 working days after we check it" />
          <Choice name="refundTo" value="store_credit" checked={refundTo === "store_credit"} onChange={() => setRefundTo("store_credit")} title="Store credit" note="A code by email, as soon as we check it" />
        </div>
        <FieldError>{fe.refundTo}</FieldError>
      </fieldset>

      <div className="border-t border-ink pt-5">
        <div className="flex items-baseline justify-between">
          <span className="text-body">Refund, once checked</span>
          <span className="tabular text-[18px] font-semibold">{naira(estimate)}</span>
        </div>
        <p className="mt-1 text-meta font-normal text-soft">Delivery isn&rsquo;t refunded. We refund after we&rsquo;ve checked the bottle.</p>
      </div>

      {state.status === "error" && state.message && <p role="alert" className="text-body text-berry">{state.message}</p>}
      <Button type="submit" block disabled={pending}>{pending ? "Sending…" : "Send return request"}</Button>
    </form>
  );
}
