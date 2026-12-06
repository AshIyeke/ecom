"use client";

import { ActionForm } from "@/components/admin/action-form";
import { useActionState } from "react";
import { addVariant, createProduct, saveImages, saveProductDetails, saveVariant, setProductStatus } from "@/lib/actions/admin/products";
import { FormMessage } from "@/components/admin/order-actions";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldHint, Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const TYPES = [["perfume", "Perfume"], ["body_mist", "Body mist"], ["hair_mist", "Hair mist"], ["sample", "Sample"], ["set", "Set"], ["gift_box", "Gift box"]];

export function NewProductForm({ brands }: { brands: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState(createProduct, {});
  return (
    <ActionForm action={action} className="flex flex-col gap-5">
      <div><Label htmlFor="np-name">Name</Label><Input id="np-name" name="name" required maxLength={120} placeholder="Oud Wood" className="h-11" /></div>
      <div>
        <Label htmlFor="np-brand">Brand</Label>
        <Select id="np-brand" name="brand_slug" required defaultValue="" className="h-11">
          <option value="" disabled>Choose…</option>
          {brands.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
        </Select>
        <FieldHint>The brand decides the shelf: ours or designer.</FieldHint>
      </div>
      <div>
        <Label htmlFor="np-type">Type</Label>
        <Select id="np-type" name="type" defaultValue="perfume" className="h-11">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
      </div>
      <div><Button size="sm" disabled={pending}>Create draft</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

type Details = {
  id: string; name: string; display_name: string | null; number: string | null; collection: string | null; type: string; concentration: string | null;
  family_id: string | null; made_for: string; intensity: number | null; key_notes: string[]; occasions: string[]; seasons: string[];
  notes: { top?: string[]; heart?: string[]; base?: string[] }; hook: string | null; story: string | null; layering_tip: string | null; nose: string | null;
  ingredients: string | null; nafdac_number: string | null; seo_title: string | null; seo_description: string | null;
  is_new: boolean; is_bestseller: boolean; bestseller_rank: number | null; shelf: string;
};

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return <div><Label htmlFor={id}>{label}</Label>{children}{hint && <FieldHint>{hint}</FieldHint>}</div>;
}

export function DetailsForm({ p, families, occasions, seasons }: { p: Details; families: { id: string; name: string }[]; occasions: string[]; seasons: string[] }) {
  const [state, action, pending] = useActionState(saveProductDetails, {});
  const own = p.shelf === "own";
  return (
    <ActionForm action={action} className="flex flex-col gap-8">
      <input type="hidden" name="id" value={p.id} />
      <fieldset className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <legend className="mb-4 text-eyebrow !text-ink">Name and type</legend>
        <Field id="d-name" label="Name"><Input id="d-name" name="name" defaultValue={p.name} required className="h-11" /></Field>
        <Field id="d-display" label="Name on the shop" hint="Leave empty to use the name."><Input id="d-display" name="display_name" defaultValue={p.display_name ?? ""} className="h-11" /></Field>
        {own && <Field id="d-number" label="Batch number" hint="As in Smoked Agarwood | 07"><Input id="d-number" name="number" defaultValue={p.number ?? ""} className="h-11" /></Field>}
        <Field id="d-collection" label="Collection"><Input id="d-collection" name="collection" defaultValue={p.collection ?? ""} className="h-11" /></Field>
        <Field id="d-type" label="Type"><Select id="d-type" name="type" defaultValue={p.type} className="h-11">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field id="d-conc" label="Concentration"><Input id="d-conc" name="concentration" defaultValue={p.concentration ?? ""} placeholder="Eau de Parfum" className="h-11" /></Field>
      </fieldset>

      <fieldset className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <legend className="mb-4 text-eyebrow !text-ink">Scent and Finder tags</legend>
        <Field id="d-family" label="Family">
          <Select id="d-family" name="family_id" defaultValue={p.family_id ?? ""} className="h-11">
            <option value="">None</option>
            {families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </Select>
        </Field>
        <Field id="d-for" label="Made for">
          <Select id="d-for" name="made_for" defaultValue={p.made_for} className="h-11">
            <option value="everyone">Everyone</option><option value="women">Women</option><option value="men">Men</option>
          </Select>
        </Field>
        <Field id="d-intensity" label="Strength (Finder)">
          <Select id="d-intensity" name="intensity" defaultValue={p.intensity ? String(p.intensity) : ""} className="h-11">
            <option value="">Not set</option><option value="1">1 · Close to skin</option><option value="2">2 · Noticed in a room</option><option value="3">3 · Fills the room</option>
          </Select>
        </Field>
        <Field id="d-key" label="Key notes" hint="Comma-separated, shown on cards."><Input id="d-key" name="key_notes" defaultValue={p.key_notes.join(", ")} className="h-11" /></Field>
        <Field id="d-top" label="Top notes"><Input id="d-top" name="notes_top" defaultValue={(p.notes.top ?? []).join(", ")} className="h-11" /></Field>
        <Field id="d-heart" label="Heart notes"><Input id="d-heart" name="notes_heart" defaultValue={(p.notes.heart ?? []).join(", ")} className="h-11" /></Field>
        <Field id="d-base" label="Base notes"><Input id="d-base" name="notes_base" defaultValue={(p.notes.base ?? []).join(", ")} className="h-11" /></Field>
        <div />
        <fieldset>
          <legend className="mb-2 text-meta">Occasions (Finder)</legend>
          <div className="flex flex-col gap-2">{occasions.map((o) => <Checkbox key={o} name="occasions" value={o} defaultChecked={p.occasions.includes(o)} label={o} />)}</div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-meta">Seasons</legend>
          <div className="flex flex-col gap-2">{seasons.map((o) => <Checkbox key={o} name="seasons" value={o} defaultChecked={p.seasons.includes(o)} label={o} />)}</div>
        </fieldset>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className="mb-4 text-eyebrow !text-ink">Words</legend>
        <Field id="d-hook" label="One-line hook"><Input id="d-hook" name="hook" defaultValue={p.hook ?? ""} maxLength={200} className="h-11" /></Field>
        <Field id="d-story" label="Story"><Textarea id="d-story" name="story" defaultValue={p.story ?? ""} rows={5} /></Field>
        <Field id="d-layer" label="Layering tip"><Input id="d-layer" name="layering_tip" defaultValue={p.layering_tip ?? ""} className="h-11" /></Field>
        {own && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field id="d-nose" label="Perfumer"><Input id="d-nose" name="nose" defaultValue={p.nose ?? ""} className="h-11" /></Field>
            <Field id="d-nafdac" label="NAFDAC number"><Input id="d-nafdac" name="nafdac_number" defaultValue={p.nafdac_number ?? ""} className="h-11" /></Field>
          </div>
        )}
        <Field id="d-ingr" label="Ingredients"><Textarea id="d-ingr" name="ingredients" defaultValue={p.ingredients ?? ""} rows={3} /></Field>
      </fieldset>

      <fieldset className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <legend className="mb-4 text-eyebrow !text-ink">Shop placement and search</legend>
        <Checkbox name="is_new" defaultChecked={p.is_new} label="Show in New" />
        <div className="flex items-center gap-3">
          <Checkbox name="is_bestseller" defaultChecked={p.is_bestseller} label="Bestseller, rank" />
          <Input aria-label="Bestseller rank" name="bestseller_rank" inputMode="numeric" defaultValue={p.bestseller_rank ?? ""} className="h-11 w-20" />
        </div>
        <Field id="d-seot" label="SEO title" hint="Up to 70 characters. Empty uses the name."><Input id="d-seot" name="seo_title" maxLength={70} defaultValue={p.seo_title ?? ""} className="h-11" /></Field>
        <Field id="d-seod" label="SEO description" hint="Up to 160 characters."><Textarea id="d-seod" name="seo_description" maxLength={160} rows={2} defaultValue={p.seo_description ?? ""} /></Field>
      </fieldset>

      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-canvas px-5 py-4">
        <Button size="sm" disabled={pending}>Save details</Button>
        <FormMessage state={state} />
      </div>
    </ActionForm>
  );
}

export function StatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(setProductStatus, {});
  const options = status === "published" ? [["draft", "Unpublish"], ["archived", "Archive"]] : status === "draft" ? [["published", "Publish"], ["archived", "Archive"]] : [["draft", "Restore as draft"]];
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {options.map(([to, label]) => (
          <ActionForm key={to} action={action}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={to} />
            <Button size="sm" variant={to === "published" ? "primary" : "secondary"} disabled={pending}>{label}</Button>
          </ActionForm>
        ))}
      </div>
      <FormMessage state={state} />
    </div>
  );
}

type V = { id: string; sku: string; size_ml: number | null; price_ngn: number; sale_price_ngn: number | null; sale_starts_at: string | null; sale_ends_at: string | null; cost_ngn: number | null; reorder_point: number; status: string; is_sample: boolean };
const day = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 10) : "");

export function VariantForm({ v, stock }: { v: V; stock: { on_hand: number; available: number } | null }) {
  const [state, action, pending] = useActionState(saveVariant, {});
  const margin = v.cost_ngn && v.price_ngn ? Math.round(((v.price_ngn / 1.075 - v.cost_ngn) / (v.price_ngn / 1.075)) * 100) : null;
  return (
    <ActionForm action={action} className="border-t border-line py-5 first:border-0 first:pt-0">
      <input type="hidden" name="variantId" value={v.id} />
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-body font-medium">{v.size_ml ? `${v.size_ml} ml` : "One size"}{v.is_sample ? " sample" : ""} <span className="text-meta font-normal text-soft">{v.sku}</span></p>
        <p className="text-meta font-normal text-soft">{stock ? `${stock.on_hand} on hand · ${stock.available} free to sell` : "No stock yet"}{margin != null ? ` · margin ${margin}% before VAT` : ""}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div><Label htmlFor={`p-${v.id}`}>Price (₦, VAT in)</Label><Input id={`p-${v.id}`} name="price" inputMode="numeric" defaultValue={v.price_ngn} className="h-11 tabular-nums" /></div>
        <div><Label htmlFor={`s-${v.id}`}>Sale price (₦)</Label><Input id={`s-${v.id}`} name="sale" inputMode="numeric" defaultValue={v.sale_price_ngn ?? ""} className="h-11 tabular-nums" /></div>
        <div><Label htmlFor={`ss-${v.id}`}>Sale from</Label><Input id={`ss-${v.id}`} name="sale_starts" type="date" defaultValue={day(v.sale_starts_at)} className="h-11" /></div>
        <div><Label htmlFor={`se-${v.id}`}>Sale until</Label><Input id={`se-${v.id}`} name="sale_ends" type="date" defaultValue={day(v.sale_ends_at)} className="h-11" /></div>
        <div><Label htmlFor={`c-${v.id}`}>Landed cost (₦)</Label><Input id={`c-${v.id}`} name="cost" inputMode="numeric" defaultValue={v.cost_ngn ?? ""} className="h-11 tabular-nums" /></div>
        <div><Label htmlFor={`r-${v.id}`}>Reorder at</Label><Input id={`r-${v.id}`} name="reorder" inputMode="numeric" defaultValue={v.reorder_point} className="h-11 tabular-nums" /></div>
        <div>
          <Label htmlFor={`st-${v.id}`}>On the shop</Label>
          <Select id={`st-${v.id}`} name="status" defaultValue={v.status} className="h-11"><option value="published">Shown</option><option value="draft">Hidden</option><option value="archived">Archived</option></Select>
        </div>
        <div><Label htmlFor={`why-${v.id}`}>Why the price changed</Label><Input id={`why-${v.id}`} name="reason" placeholder="Only if it did" className="h-11" /></div>
      </div>
      <div className="mt-3"><Button size="sm" variant="secondary" disabled={pending}>Save size</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function AddVariantForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(addVariant, {});
  return (
    <ActionForm action={action} className="grid grid-cols-2 items-end gap-3 border-t border-line pt-5 md:grid-cols-4">
      <input type="hidden" name="productId" value={productId} />
      <div><Label htmlFor="nv-size">New size (ml)</Label><Input id="nv-size" name="size" inputMode="numeric" className="h-11" /></div>
      <div><Label htmlFor="nv-price">Price (₦)</Label><Input id="nv-price" name="price" inputMode="numeric" className="h-11" /></div>
      <div><Label htmlFor="nv-sku">SKU (optional)</Label><Input id="nv-sku" name="sku" className="h-11" /></div>
      <div><Button size="sm" variant="secondary" disabled={pending}>Add size</Button></div>
      <div className="col-span-full"><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function ImagesForm({ productId, images }: { productId: string; images: { id: string; url: string; alt: string | null; sort: number; is_primary: boolean }[] }) {
  const [state, action, pending] = useActionState(saveImages, {});
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="productId" value={productId} />
      {images.map((img, i) => (
        <div key={img.id} className="grid grid-cols-[64px_1fr] gap-4 border-b border-line pb-4">
          <input type="hidden" name="imageId" value={img.id} />
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of external photo URLs */}
          <img src={img.url} alt="" className="size-16 bg-panel object-contain" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_80px]">
            <div><Label htmlFor={`alt-${img.id}`}>Alt text</Label><Input id={`alt-${img.id}`} name={`alt-${img.id}`} defaultValue={img.alt ?? ""} className="h-10" /></div>
            <div><Label htmlFor={`sort-${img.id}`}>Order</Label><Input id={`sort-${img.id}`} name={`sort-${img.id}`} inputMode="numeric" defaultValue={img.sort ?? i} className="h-10" /></div>
            <div className="flex flex-wrap gap-5 text-meta font-normal">
              <label className="flex items-center gap-2"><input type="radio" name="primary" value={img.id} defaultChecked={img.is_primary || (i === 0 && !images.some((x) => x.is_primary))} className="accent-ink" /> Main photo</label>
              <label className="flex items-center gap-2 text-berry"><input type="checkbox" name={`remove-${img.id}`} className="accent-berry" /> Remove</label>
            </div>
          </div>
        </div>
      ))}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3"><Label htmlFor="img-url">Add a photo (link)</Label><Input id="img-url" name="newUrl" type="url" placeholder="https://" className="h-11" /></div>
        <div className="sm:col-span-2"><Label htmlFor="img-alt">Alt text</Label><Input id="img-alt" name="newAlt" className="h-11" /></div>
        <div><Label htmlFor="img-credit">Credit</Label><Input id="img-credit" name="newCredit" className="h-11" /></div>
      </div>
      <div><Button size="sm" variant="secondary" disabled={pending}>Save photos</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}
