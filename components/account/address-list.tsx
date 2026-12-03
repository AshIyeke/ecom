"use client";

import { useState, useTransition, useCallback } from "react";
import type { Address } from "@/lib/data/account";
import { deleteAddress, setDefaultAddress } from "@/lib/actions/account";
import { Button } from "@/components/ui/button";
import { AddressForm } from "./address-form";

export function AddressList({ addresses }: { addresses: Address[] }) {
  const [editing, setEditing] = useState<string | null>(addresses.length === 0 ? "new" : null);
  const [pending, start] = useTransition();
  const close = useCallback(() => setEditing(null), []);

  return (
    <div className="flex flex-col gap-4">
      {addresses.map((a) =>
        editing === a.id ? (
          <div key={a.id} className="border border-ink p-5">
            <AddressForm address={a} onDone={close} />
          </div>
        ) : (
          <article key={a.id} className="flex flex-col gap-4 border border-line p-5 sm:flex-row sm:justify-between">
            <div className="text-body">
              <p className="flex items-center gap-3">
                <span className="font-medium">{a.label}</span>
                {a.isDefault && <span className="bg-panel px-2 py-0.5 text-meta">Default</span>}
              </p>
              {a.recipientName && <p className="mt-1">{a.recipientName}</p>}
              <p className="mt-1">{[a.street, a.area, a.state].filter(Boolean).join(", ")}</p>
              {a.landmark && <p className="text-soft">{a.landmark}</p>}
              {a.phone && <p className="tabular text-soft">{a.phone}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap items-start gap-x-4 gap-y-2 text-body">
              <button type="button" className="underline underline-offset-4" onClick={() => setEditing(a.id)}>Edit</button>
              {!a.isDefault && (
                <button type="button" className="underline underline-offset-4 disabled:opacity-40" disabled={pending} onClick={() => start(() => setDefaultAddress(a.id))}>
                  Make default
                </button>
              )}
              <button
                type="button"
                className="text-berry underline underline-offset-4 disabled:opacity-40"
                disabled={pending}
                onClick={() => start(() => deleteAddress(a.id))}
                aria-label={`Remove ${a.label} address`}
              >
                Remove
              </button>
            </div>
          </article>
        ),
      )}
      {editing === "new" ? (
        <div className="border border-ink p-5">
          <h2 className="mb-5 text-btn-lg">New address</h2>
          <AddressForm onDone={close} />
        </div>
      ) : (
        <div>
          <Button variant="secondary" size="sm" onClick={() => setEditing("new")}>Add an address</Button>
        </div>
      )}
    </div>
  );
}
