"use client";

import { useCallback, useState, useTransition } from "react";
import type { Address } from "@/lib/data/account";
import { deleteAddress, setDefaultAddress } from "@/lib/actions/account";
import { cn } from "@/lib/utils";
import { AddressForm } from "./address-form";

const action = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 disabled:opacity-40";

/** Address cards (Figma 221:900): default card in a 1.5 px ink frame with a peach tag, then a dashed "Add an address" tile. */
export function AddressList({ addresses }: { addresses: Address[] }) {
  const [editing, setEditing] = useState<string | null>(addresses.length === 0 ? "new" : null);
  const [pending, start] = useTransition();
  const close = useCallback(() => setEditing(null), []);
  const current = addresses.find((a) => a.id === editing);

  return (
    <div className="flex flex-col gap-8 lg:gap-10">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {addresses.map((a) => (
          <li
            key={a.id}
            className={cn(
              "flex flex-col gap-2.5 bg-canvas p-5 lg:min-h-60 lg:p-7",
              a.isDefault ? "outline-[1.5px] -outline-offset-[1.5px] outline-ink" : "border border-line",
              editing === a.id && "bg-panel",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium tracking-[0.05em] uppercase">{a.label}</p>
              {a.isDefault && <span className="bg-peach px-2 py-1 text-[10px] font-medium tracking-[0.04em] uppercase">Default</span>}
            </div>
            {a.recipientName && <p className="text-[15px] font-medium">{a.recipientName}</p>}
            <p className="text-[15px]">{[a.street, a.area, a.state].filter(Boolean).join(", ")}</p>
            {a.landmark && <p className="text-[13px] text-soft">Landmark: {a.landmark}</p>}
            {a.phone && <p className="text-[13px] text-soft">Phone ending {a.phone.slice(-2)}</p>}
            <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-2.5">
              <button type="button" className={action} onClick={() => setEditing(a.id)} aria-label={`Edit ${a.label} address`}>Edit</button>
              <button type="button" className={cn(action, "text-soft")} disabled={pending} onClick={() => start(() => deleteAddress(a.id))} aria-label={`Remove ${a.label} address`}>
                Remove
              </button>
              {!a.isDefault && (
                <button type="button" className={action} disabled={pending} onClick={() => start(() => setDefaultAddress(a.id))} aria-label={`Make ${a.label} your default address`}>
                  Make default
                </button>
              )}
            </div>
          </li>
        ))}
        {editing !== "new" && (
          <li>
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="flex h-full min-h-28 w-full flex-col items-center justify-center gap-2 border border-dashed border-ink hover:bg-panel lg:min-h-60"
            >
              <span aria-hidden className="text-[28px] leading-none font-light">+</span>
              <span className="text-[12px] font-medium tracking-[0.04em] uppercase">Add an address</span>
            </button>
          </li>
        )}
      </ul>

      {editing && (editing === "new" || current) && (
        <section aria-labelledby="address-form" className="flex flex-col gap-5 bg-panel p-5 max-lg:-mx-4 max-lg:px-4 lg:px-10 lg:py-9">
          <h2 id="address-form" className="text-[20px] font-light uppercase lg:text-[24px]">{current ? `Edit ${current.label}` : "Add an address"}</h2>
          <AddressForm key={editing} address={current} onDone={close} />
        </section>
      )}
    </div>
  );
}
