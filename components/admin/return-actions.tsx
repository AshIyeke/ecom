"use client";

import { ActionForm } from "@/components/admin/action-form";
import { useActionState, useState } from "react";
import { decideReturn, receiveReturn, refundReturn } from "@/lib/actions/admin/returns";
import { FormMessage } from "@/components/admin/order-actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function DecideReturn({ returnId }: { returnId: string }) {
  const [state, action, pending] = useActionState(decideReturn, {});
  const [decline, setDecline] = useState(false);
  return (
    <ActionForm action={action}>
      <input type="hidden" name="returnId" value={returnId} />
      <input type="hidden" name="decision" value={decline ? "declined" : "approved"} />
      <Label htmlFor="decision-note">{decline ? "Why is it declined? (the shopper sees this)" : "Note to the shopper (optional)"}</Label>
      <Textarea id="decision-note" name="note" rows={2} maxLength={500} required={decline} />
      <div className="mt-4 flex flex-wrap gap-3">
        {decline ? (
          <>
            <Button size="sm" className="border-berry bg-berry hover:bg-berry/90" disabled={pending}>Decline return</Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setDecline(false)}>Back</Button>
          </>
        ) : (
          <>
            <Button size="sm" disabled={pending}>Approve return</Button>
            <Button size="sm" variant="secondary" type="button" onClick={() => setDecline(true)}>Decline…</Button>
          </>
        )}
      </div>
      <FormMessage state={state} />
    </ActionForm>
  );
}

export function ReceiveReturn({ returnId, lines }: { returnId: string; lines: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(receiveReturn, {});
  return (
    <ActionForm action={action} className="flex flex-col gap-5">
      <input type="hidden" name="returnId" value={returnId} />
      <fieldset>
        <legend className="mb-2 text-meta">Was the cellophane still sealed?</legend>
        <div className="flex gap-6 text-body">
          <label className="flex items-center gap-2"><input type="radio" name="sealed" value="yes" defaultChecked className="accent-ink" /> Sealed</label>
          <label className="flex items-center gap-2"><input type="radio" name="sealed" value="no" className="accent-ink" /> Opened or damaged</label>
        </div>
      </fieldset>
      {lines.map((l) => (
        <div key={l.id}>
          <Label htmlFor={`line-${l.id}`}>{l.label}</Label>
          <Select id={`line-${l.id}`} name={`line-${l.id}`} defaultValue="restock" className="h-11">
            <option value="restock">Back on the shelf (stock room)</option>
            <option value="write_off">Write off (not sellable)</option>
          </Select>
        </div>
      ))}
      <div>
        <Label htmlFor="receive-note">What you found (optional)</Label>
        <Textarea id="receive-note" name="note" rows={2} maxLength={500} />
      </div>
      <div><Button size="sm" disabled={pending}>Mark received</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

const HOW: Record<string, string> = { store_credit: "store_credit", card: "paystack", original_method: "paystack", bank_transfer: "manual" };

export function RefundReturn({ returnId, suggested, refundTo }: { returnId: string; suggested: number; refundTo: string }) {
  const [state, action, pending] = useActionState(refundReturn, {});
  const [close, setClose] = useState(false);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="returnId" value={returnId} />
      <input type="hidden" name="close" value={close ? "yes" : "no"} />
      {close ? (
        <div>
          <Label htmlFor="close-note">Why no refund? (the shopper sees this)</Label>
          <Textarea id="close-note" name="note" rows={2} maxLength={500} required />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="refund-amount">Amount (₦)</Label>
            <Input id="refund-amount" name="amount" inputMode="numeric" defaultValue={String(suggested)} className="h-11 tabular-nums" required />
          </div>
          <div>
            <Label htmlFor="refund-how-r">How</Label>
            <Select id="refund-how-r" name="refundHow" defaultValue={HOW[refundTo] ?? "paystack"} className="h-11">
              <option value="paystack">Back to how they paid (Paystack)</option>
              <option value="store_credit">Store credit code</option>
              <option value="manual">I refunded it outside Paystack</option>
            </Select>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {close ? (
          <>
            <Button size="sm" disabled={pending}>Close without refund</Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setClose(false)}>Back</Button>
          </>
        ) : (
          <>
            <Button size="sm" disabled={pending}>Refund</Button>
            <Button size="sm" variant="secondary" type="button" onClick={() => setClose(true)}>No refund…</Button>
          </>
        )}
      </div>
      <FormMessage state={state} />
    </ActionForm>
  );
}
