"use client";

import { useActionState } from "react";
import { trackOrder, type TrackState } from "@/lib/actions/track";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { OrderTimeline, OrderLines, StatusBadge, DeliveryBlock } from "@/components/order/order-parts";
import { dateTime } from "@/lib/format";

export function TrackForm() {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, { status: "idle" });
  const o = state.order;
  return (
    <>
      <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
        <div>
          <Label htmlFor="number">Order number</Label>
          <Input id="number" name="number" placeholder="OO-10482" required autoComplete="off" />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <Button type="submit" disabled={pending}>{pending ? "Looking…" : "Track"}</Button>
      </form>
      {(state.status === "error" || state.status === "missing") && <FieldError>{state.message}</FieldError>}

      {o && (
        <section className="mt-12 border-t border-line pt-10" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-title">{o.number}</h2>
            <StatusBadge status={o.status} />
          </div>
          <p className="mt-1 text-meta font-normal text-soft">Placed {dateTime(o.placedAt)}</p>
          <div className="mt-8"><OrderTimeline order={o} /></div>
          {o.status === "with_rider" && o.delivery?.riderFirstName && (
            <p className="mt-6 bg-sage-bg p-4 text-body text-sage">
              {o.delivery.riderFirstName} is on the way{o.delivery.riderPhone ? <> · <a href={`tel:${o.delivery.riderPhone}`} className="underline">{o.delivery.riderPhone}</a></> : null}
            </p>
          )}
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <DeliveryBlock order={o} />
            <OrderLines order={o} hidePrices={!!o.gift.hide_prices} />
          </div>
        </section>
      )}
    </>
  );
}
