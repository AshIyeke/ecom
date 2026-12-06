"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { moderateReview, saveCustomerNote, saveDiscount, toggleDiscount } from "@/lib/actions/admin/catalogue-extras";
import { FormMessage } from "@/components/admin/order-actions";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldHint, Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ReviewModeration({ id, status, featured, reply }: { id: string; status: string; featured: boolean; reply: string | null }) {
  const [state, action, pending] = useActionState(moderateReview, {});
  return (
    <ActionForm action={action} className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
      <input type="hidden" name="reviewId" value={id} />
      <div>
        <Label htmlFor={`reply-${id}`}>Reply from the shop (shown under the review)</Label>
        <Textarea id={`reply-${id}`} name="reply" defaultValue={reply ?? ""} rows={2} maxLength={1000} />
      </div>
      <Checkbox name="featured" defaultChecked={featured} label="Feature on the product page" />
      <div className="flex flex-wrap gap-3">
        <Button size="sm" name="status" value="published" disabled={pending}>{status === "published" ? "Save" : "Publish"}</Button>
        {status !== "hidden" && <Button size="sm" variant="secondary" name="status" value="hidden" disabled={pending}>Hide</Button>}
      </div>
      <FormMessage state={state} />
    </ActionForm>
  );
}

type Code = {
  id?: string; code?: string; type?: string; value?: number; min_order_ngn?: number | null; max_discount_ngn?: number | null;
  max_uses?: number | null; max_uses_per_customer?: number | null; starts_at?: string | null; ends_at?: string | null;
  first_order_only?: boolean; note?: string | null; active?: boolean;
};
const lagosDay = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 10) : "");
const EDITABLE = [["percent", "Percentage off"], ["fixed", "Naira off"], ["free_delivery", "Free delivery"]];

export function DiscountForm({ code }: { code?: Code }) {
  const [state, action, pending] = useActionState(saveDiscount, {});
  const [type, setType] = useState(code?.type ?? "percent");
  const types = EDITABLE.some(([k]) => k === type) ? EDITABLE : [[type, type.replace("_", " ")], ...EDITABLE];
  return (
    <ActionForm key={state.at ?? 0} action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {code?.id && <input type="hidden" name="id" value={code.id} />}
      <div>
        <Label htmlFor="d-code">Code</Label>
        <Input id="d-code" name="code" defaultValue={code?.code} required maxLength={30} className="h-11 uppercase" autoCapitalize="characters" />
      </div>
      <div>
        <Label htmlFor="d-type">Kind</Label>
        <Select id="d-type" name="type" value={type} onChange={(e) => setType(e.target.value)} className="h-11">{types.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      </div>
      {type !== "free_delivery" && (
        <div>
          <Label htmlFor="d-value">{type === "percent" ? "Percent off" : "Naira off (₦)"}</Label>
          <Input id="d-value" name="value" defaultValue={code?.value ?? ""} inputMode="numeric" required className="h-11 tabular-nums" />
        </div>
      )}
      <div>
        <Label htmlFor="d-min">Minimum bag (₦)</Label>
        <Input id="d-min" name="min_order" defaultValue={code?.min_order_ngn ?? ""} inputMode="numeric" className="h-11 tabular-nums" />
      </div>
      {type === "percent" && (
        <div>
          <Label htmlFor="d-cap">Most it takes off (₦)</Label>
          <Input id="d-cap" name="max_discount" defaultValue={code?.max_discount_ngn ?? ""} inputMode="numeric" className="h-11 tabular-nums" />
        </div>
      )}
      <div>
        <Label htmlFor="d-uses">Uses in total</Label>
        <Input id="d-uses" name="max_uses" defaultValue={code?.max_uses ?? ""} inputMode="numeric" placeholder="No limit" className="h-11 tabular-nums" />
      </div>
      <div>
        <Label htmlFor="d-per">Uses per shopper</Label>
        <Input id="d-per" name="per_customer" defaultValue={code?.max_uses_per_customer ?? ""} inputMode="numeric" placeholder="No limit" className="h-11 tabular-nums" />
      </div>
      <div>
        <Label htmlFor="d-start">Starts</Label>
        <Input id="d-start" name="starts" type="date" defaultValue={lagosDay(code?.starts_at)} className="h-11" />
      </div>
      <div>
        <Label htmlFor="d-end">Ends (end of day, Lagos)</Label>
        <Input id="d-end" name="ends" type="date" defaultValue={lagosDay(code?.ends_at)} className="h-11" />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="d-note">Note for staff</Label>
        <Input id="d-note" name="note" defaultValue={code?.note ?? ""} maxLength={200} className="h-11" />
        <FieldHint>Where it was given out, for example a newsletter or a partner.</FieldHint>
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <Checkbox name="first_order_only" defaultChecked={code?.first_order_only} label="First order only" />
        {code?.id && <input type="hidden" name="active" value={code.active ? "on" : "off"} />}
      </div>
      <div className="sm:col-span-2"><Button size="sm" disabled={pending}>{code?.id ? "Save code" : "Create code"}</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function ToggleDiscount({ id, active }: { id: string; active: boolean }) {
  const [state, action, pending] = useActionState(toggleDiscount, {});
  return (
    <ActionForm action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={String(!active)} />
      <Button size="sm" variant="secondary" disabled={pending}>{active ? "Switch off" : "Switch on"}</Button>
      <FormMessage state={state} />
    </ActionForm>
  );
}

export function CustomerNoteForm({ userId, note }: { userId: string; note: string | null }) {
  const [state, action, pending] = useActionState(saveCustomerNote, {});
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <input type="hidden" name="userId" value={userId} />
      <Label htmlFor="c-note" className="sr-only">Staff note</Label>
      <Textarea id="c-note" name="note" defaultValue={note ?? ""} rows={4} maxLength={2000} placeholder="Only staff see this." />
      <div><Button size="sm" variant="secondary" disabled={pending}>Save note</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}
