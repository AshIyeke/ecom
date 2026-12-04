"use client";

import { useActionState } from "react";
import { trackOrder, type TrackState } from "@/lib/actions/track";

const label = "text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
const input = "h-[52px] w-full border border-ink bg-canvas px-4 text-[14px] placeholder:text-soft aria-[invalid=true]:border-berry";

/** Track form (Figma 203:486): order number, email or phone, Track order. */
export function TrackForm({ number }: { number?: string }) {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, { status: "idle" });
  const failed = state.status === "error" || state.status === "missing";
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
      <div className="flex flex-1 flex-col gap-2">
        <label htmlFor="number" className={label}>Order number</label>
        <input id="number" name="number" defaultValue={state.number ?? number} placeholder="OO-10482" required autoComplete="off" aria-invalid={failed} aria-describedby={failed ? "track-error" : undefined} className={input} />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <label htmlFor="contact" className={label}>Email or phone</label>
        <input id="contact" name="contact" defaultValue={state.contact} placeholder="you@example.com" required autoComplete="email" aria-invalid={failed} aria-describedby={failed ? "track-error" : undefined} className={input} />
      </div>
      <button type="submit" disabled={pending} className="flex h-[52px] shrink-0 items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60 max-sm:mt-1">
        {pending ? "Looking…" : "Track order"}
      </button>
      </div>
      {failed && (
        <p id="track-error" role="alert" className="text-[13px] text-berry">
          {state.message}
        </p>
      )}
    </form>
  );
}
