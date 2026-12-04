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

/** "14:00" → "2 pm" */
export function clock(hhmm: string | undefined): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${suffix}`;
}

/** "Today, 11:42 am", "Yesterday, 9 am" or "30 Nov, 11:42 am" (Lagos time). */
export function friendlyTime(value: string | Date | null | undefined, now: Date = new Date()): string {
  if (!value) return "";
  const d = new Date(value);
  const day = (x: Date) => new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: LAGOS }).format(x);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: LAGOS })
    .format(d)
    .replace(":00", "")
    .replace(/\s?(am|pm)$/i, (m) => ` ${m.trim().toLowerCase()}`);
  const yesterday = new Date(now.getTime() - 86_400_000);
  const label = day(d) === day(now) ? "Today" : day(d) === day(yesterday) ? "Yesterday" : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: LAGOS }).format(d);
  return `${label}, ${time}`;
}
