"use client";

import { useTransition } from "react";
import { cancelAlert } from "@/lib/actions/account";

/** "Turn off" on an alert row (Figma 221:1491). */
export function CancelAlert({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => cancelAlert(id))}
      className="shrink-0 text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 disabled:opacity-40"
      aria-label={`Turn off the alert for ${name}`}
    >
      {pending ? "Turning off…" : "Turn off"}
    </button>
  );
}
