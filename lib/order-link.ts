import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Order numbers are sequential, so pages that show an order to a guest
 * (thanks, transfer) need a token only we can make: HMAC of the number.
 */
function key() {
  return process.env.ORDER_LINK_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
}

export function orderToken(number: string): string {
  return createHmac("sha256", key()).update(`order:${number}`).digest("base64url").slice(0, 24);
}

export function checkOrderToken(number: string, token: string | null | undefined): boolean {
  if (!token) return false;
  const a = Buffer.from(orderToken(number));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The shop's own address, for payment callbacks and email links. Preview
 * deployments use their own URL so a test payment never lands on production.
 */
export function siteUrl(): string {
  if (process.env.VERCEL_ENV === "preview") {
    const host = process.env.VERCEL_BRANCH_URL ?? process.env.VERCEL_URL;
    if (host) return `https://${host}`;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
