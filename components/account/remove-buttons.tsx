"use client";

import { useTransition } from "react";
import { cancelAlert, removeFromWishlist } from "@/lib/actions/account";

export function RemoveFromWishlist({ productId, name }: { productId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => removeFromWishlist(productId))}
      className="relative z-10 text-meta underline underline-offset-4 disabled:opacity-40"
      aria-label={`Remove ${name} from your wishlist`}
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

export function CancelAlert({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => cancelAlert(id))}
      className="text-body underline underline-offset-4 disabled:opacity-40"
      aria-label={`Stop the alert for ${name}`}
    >
      {pending ? "Stopping…" : "Stop alert"}
    </button>
  );
}
