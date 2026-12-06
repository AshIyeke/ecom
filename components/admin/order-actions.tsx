"use client";

import { ActionForm } from "@/components/admin/action-form";
import { useActionState, useState } from "react";
import { moveOrder, refundCancelledOrder, resendMessage, saveDelivery, saveStaffNote, type AdminFormState } from "@/lib/actions/admin/orders";
import { confirmPayment } from "@/lib/actions/admin/new-order";
import type { StaffMove } from "@/lib/domain/order-status";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function FormMessage({ state }: { state: AdminFormState }) {
  if (state.error) return <p role="alert" className="mt-3 text-meta text-berry">{state.error}</p>;
  if (state.message) return <p role="status" className="mt-3 text-meta text-sage">{state.message}</p>;
  return null;
}

/** The next steps for this order, as buttons. Steps that need a reason open a small form first. */
export function OrderMoves({ orderId, moves, canCancel, wasPaid }: { orderId: string; moves: StaffMove[]; canCancel: boolean; wasPaid: boolean }) {
  const [state, action, pending] = useActionState(moveOrder, {});
  const [open, setOpen] = useState<StaffMove | null>(null);
  const shown = moves.filter((m) => m.to !== "cancelled" || canCancel);
  if (!shown.length) return <div><p className="text-body text-soft">No steps left for staff on this order.</p><FormMessage state={state} /></div>;

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {shown.map((m) =>
          m.needsNote ? (
            <Button key={m.to} type="button" size="sm" variant="secondary" onClick={() => setOpen(open?.to === m.to ? null : m)} aria-expanded={open?.to === m.to}
              className={cn(m.tone === "danger" && "border-berry text-berry hover:bg-berry hover:text-on-ink")}>
              {m.label}
            </Button>
          ) : (
            <ActionForm key={m.to} action={action}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="to" value={m.to} />
              <Button size="sm" variant={m.tone === "primary" ? "primary" : "secondary"} disabled={pending}>{m.label}</Button>
            </ActionForm>
          ),
        )}
      </div>
      {open && (
        <ActionForm action={action} className="mt-4 border border-line p-4">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value={open.to} />
          <Label htmlFor="move-note">{open.to === "cancelled" ? "Why is it cancelled? (the shopper sees this)" : "What happened?"}</Label>
          <Textarea id="move-note" name="note" rows={2} required maxLength={300} />
          {open.to === "cancelled" && wasPaid && (
            <div className="mt-4">
              <Label htmlFor="refund-how">Refund</Label>
              <Select id="refund-how" name="refundHow" defaultValue="paystack" className="h-11">
                <option value="paystack">Back to how they paid (Paystack)</option>
                <option value="store_credit">Store credit code</option>
                <option value="manual">I refunded it outside Paystack</option>
              </Select>
            </div>
          )}
          <div className="mt-4 flex gap-3">
            <Button size="sm" variant="primary" disabled={pending}>{open.label}</Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(null)}>Keep as is</Button>
          </div>
        </ActionForm>
      )}
      <FormMessage state={state} />
    </div>
  );
}

export function RefundCancelled({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(refundCancelledOrder, {});
  return (
    <ActionForm action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="min-w-60 flex-1">
        <Label htmlFor="refund-how-c">Refund the order</Label>
        <Select id="refund-how-c" name="refundHow" defaultValue="paystack" className="h-11">
          <option value="paystack">Back to how they paid (Paystack)</option>
          <option value="store_credit">Store credit code</option>
          <option value="manual">I refunded it outside Paystack</option>
        </Select>
      </div>
      <Button size="sm" disabled={pending}>Refund</Button>
      <div className="basis-full"><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function DeliveryForm({ orderId, initial }: { orderId: string; initial: { courier?: string | null; riderFirstName?: string | null; riderPhone?: string | null; trackingUrl?: string | null } }) {
  const [state, action, pending] = useActionState(saveDelivery, {});
  return (
    <ActionForm action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <input type="hidden" name="orderId" value={orderId} />
      <div><Label htmlFor="courier">Courier</Label><Input id="courier" name="courier" defaultValue={initial.courier ?? ""} placeholder="Own rider, GIG, Kwik…" className="h-11" /></div>
      <div><Label htmlFor="tracking">Tracking link</Label><Input id="tracking" name="trackingUrl" type="url" defaultValue={initial.trackingUrl ?? ""} placeholder="https://" className="h-11" /></div>
      <div><Label htmlFor="rider">Rider&rsquo;s first name</Label><Input id="rider" name="riderFirstName" defaultValue={initial.riderFirstName ?? ""} className="h-11" /></div>
      <div><Label htmlFor="rider-phone">Rider&rsquo;s phone</Label><Input id="rider-phone" name="riderPhone" type="tel" defaultValue={initial.riderPhone ?? ""} placeholder="+234" className="h-11" /></div>
      <div className="sm:col-span-2"><Button size="sm" variant="secondary" disabled={pending}>Save delivery</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function StaffNoteForm({ orderId, initial }: { orderId: string; initial: string | null }) {
  const [state, action, pending] = useActionState(saveStaffNote, {});
  return (
    <ActionForm action={action}>
      <input type="hidden" name="orderId" value={orderId} />
      <Label htmlFor="staff-note" className="sr-only">Staff note</Label>
      <Textarea id="staff-note" name="note" rows={3} defaultValue={initial ?? ""} maxLength={2000} placeholder="Only staff see this." />
      <Button size="sm" variant="secondary" className="mt-3" disabled={pending}>Save note</Button>
      <FormMessage state={state} />
    </ActionForm>
  );
}

export function ResendForm({ orderId, options }: { orderId: string; options: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState(resendMessage, {});
  if (!options.length) return <p className="text-body text-soft">Nothing to send again at this step.</p>;
  return (
    <ActionForm action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="min-w-48 flex-1">
        <Label htmlFor="template">Send again</Label>
        <Select id="template" name="template" className="h-11">{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>
      </div>
      <Button size="sm" variant="secondary" disabled={pending}>Send</Button>
      <div className="basis-full"><FormMessage state={state} /></div>
    </ActionForm>
  );
}

/** Unpaid orders: the pay-by-link page to send again, and "they paid us directly" (transfer to the shop's account, cash or card in person). */
export function PaymentTools({ orderId, link, canConfirm }: { orderId: string; link: string; canConfirm: boolean }) {
  const [state, action, pending] = useActionState(confirmPayment, {});
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4 flex flex-col gap-4 border-t border-line pt-4">
      <div>
        <Label htmlFor="pay-link">Payment link</Label>
        <div className="flex">
          <Input id="pay-link" readOnly value={link} className="h-11 min-w-0 flex-1 text-meta" onFocus={(e) => e.currentTarget.select()} />
          <Button type="button" size="sm" variant="secondary" className="h-11 shrink-0 border-l-0" onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true))}>
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
      {canConfirm && (
        <ActionForm action={action} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="orderId" value={orderId} />
          <div className="min-w-48 flex-1">
            <Label htmlFor="how">They paid us directly</Label>
            <Select id="how" name="how" className="h-11">
              <option value="bank_transfer">Transfer to the shop&rsquo;s account</option>
              <option value="in_person">Cash or card, in person</option>
            </Select>
          </div>
          <Button size="sm" variant="primary" disabled={pending}>Mark as paid</Button>
          <div className="basis-full"><FormMessage state={state} /></div>
        </ActionForm>
      )}
    </div>
  );
}
