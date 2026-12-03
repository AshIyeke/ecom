"use server";

import { z } from "zod";
import { findOrderByNumberAndEmail, type OrderView } from "@/lib/data/orders";

export type TrackState = { status: "idle" | "found" | "missing" | "error"; message?: string; order?: OrderView };

const schema = z.object({
  number: z.string().trim().regex(/^(OO-)?\d{4,7}$/i, "Order numbers look like OO-10482."),
  email: z.string().trim().email("Enter the email you ordered with."),
});

export async function trackOrder(_: TrackState, form: FormData): Promise<TrackState> {
  const parsed = schema.safeParse({ number: form.get("number"), email: form.get("email") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const raw = parsed.data.number.toUpperCase();
  const number = raw.startsWith("OO-") ? raw : `OO-${raw}`;
  const order = await findOrderByNumberAndEmail(number, parsed.data.email);
  if (!order) return { status: "missing", message: "We couldn't find an order with that number and email. Check both, or contact us." };
  return { status: "found", order };
}
