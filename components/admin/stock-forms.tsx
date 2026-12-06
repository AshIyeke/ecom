"use client";

import { ActionForm } from "@/components/admin/action-form";
import { useActionState, useState } from "react";
import { adjustStock, transferStock } from "@/lib/actions/admin/inventory";
import { FormMessage } from "@/components/admin/order-actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

const REASONS = [
  ["received", "Received (in)"],
  ["returned", "Returned to shelf (in)"],
  ["damaged", "Damaged (out)"],
  ["tester", "Opened as tester (out)"],
  ["decanted", "Decanted into samples (out)"],
  ["count", "Stock count (set to counted)"],
];

export function AdjustForm({ variantId, locations }: { variantId: string; locations: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(adjustStock, {});
  const [reason, setReason] = useState("received");
  return (
    <ActionForm key={state.at ?? 0} action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <input type="hidden" name="variantId" value={variantId} />
      <div>
        <Label htmlFor="adj-reason">What happened</Label>
        <Select id="adj-reason" name="reason" value={reason} onChange={(e) => setReason(e.target.value)} className="h-11">{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
      </div>
      <div>
        <Label htmlFor="adj-loc">Where</Label>
        <Select id="adj-loc" name="location" className="h-11">{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select>
      </div>
      <div><Label htmlFor="adj-qty">{reason === "count" ? "Units counted" : "Units"}</Label><Input id="adj-qty" name="qty" inputMode="numeric" required className="h-11 tabular-nums" /></div>
      <div><Label htmlFor="adj-note">Note</Label><Input id="adj-note" name="note" placeholder={reason === "received" ? "Supplier, PO or batch code" : "Optional"} className="h-11" /></div>
      <div className="sm:col-span-2"><Button size="sm" disabled={pending}>Record</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function TransferForm({ variantId, locations }: { variantId: string; locations: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(transferStock, {});
  return (
    <ActionForm key={state.at ?? 0} action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <input type="hidden" name="variantId" value={variantId} />
      <div><Label htmlFor="tr-from">From</Label><Select id="tr-from" name="from" defaultValue={locations[0]?.id} className="h-11">{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></div>
      <div><Label htmlFor="tr-to">To</Label><Select id="tr-to" name="to" defaultValue={locations[1]?.id} className="h-11">{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></div>
      <div><Label htmlFor="tr-qty">Units</Label><Input id="tr-qty" name="qty" inputMode="numeric" required className="h-11 tabular-nums" /></div>
      <div className="sm:col-span-3"><Button size="sm" variant="secondary" disabled={pending}>Move</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}
