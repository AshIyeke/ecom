import "server-only";

import { timingSafeEqual } from "node:crypto";

/** Scheduled routes are public URLs: only Vercel's scheduler knows CRON_SECRET. */
export function isCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  if (!secret || secret.length < 16) return false;
  const a = Buffer.from(`Bearer ${secret}`);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}
