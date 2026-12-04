"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { findOrderByNumberAndContact } from "@/lib/data/orders";
import { orderToken } from "@/lib/order-link";

export type TrackState = { status: "idle" | "missing" | "error"; message?: string; number?: string; contact?: string };

const schema = z.object({
  number: z.string().trim().regex(/^(OO-)?\d{4,7}$/i, "Order numbers look like OO-10482."),
  contact: z
    .string()
    .trim()
    .refine((v) => (v.includes("@") ? z.string().email().safeParse(v).success : v.replace(/\D/g, "").length >= 10), "Enter the email or phone you ordered with."),
});

/** Finds the order, then shows it on /track through the signed order link (so the page can be bookmarked). */
export async function trackOrder(_: TrackState, form: FormData): Promise<TrackState> {
  const input = { number: String(form.get("number") ?? ""), contact: String(form.get("contact") ?? "") };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message, ...input };
  const raw = parsed.data.number.toUpperCase();
  const number = raw.startsWith("OO-") ? raw : `OO-${raw}`;
  const order = await findOrderByNumberAndContact(number, parsed.data.contact);
  if (!order) return { status: "missing", message: "We couldn't find an order with that number and email or phone. Check both, or message us.", ...input };
  redirect(`/track?number=${order.number}&t=${orderToken(order.number)}`);
}
