/** ₦185,000 — no space, no decimals (handoff: price format). */
export function naira(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "";
  const sign = amount < 0 ? "-" : "";
  return `${sign}₦${Math.round(Math.abs(amount)).toLocaleString("en-NG")}`;
}

/** "50 ml", "2 ml sample" */
export function sizeLabel(sizeMl: number | null | undefined, isSample = false): string {
  if (!sizeMl) return "";
  const ml = Number.isInteger(Number(sizeMl)) ? Number(sizeMl) : Number(sizeMl).toFixed(1);
  return isSample ? `${ml} ml sample` : `${ml} ml`;
}

const LAGOS = "Africa/Lagos";

/** 1 Dec 2026 */
export function shortDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: LAGOS }).format(new Date(value));
}

/** 1 Dec, 12:40 */
export function dateTime(value: string | Date | null | undefined): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: LAGOS,
  }).format(new Date(value));
}

/** 12:40 */
export function timeOnly(value: string | Date | null | undefined): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: LAGOS }).format(new Date(value));
}
