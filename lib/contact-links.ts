import type { ShopSettings } from "@/lib/data/settings";

export type ContactLinks = { whatsapp: string | null; email: string | null; instagram: string | null; instagramHandle: string | null };

/** Links for the shop's own channels, from Settings → Atelier. Missing or malformed values give null (the button is hidden). */
export function contactLinks(s: ShopSettings): ContactLinks {
  const a = s.atelier ?? ({} as ShopSettings["atelier"]);
  const digits = a?.whatsapp?.replace(/\D/g, "") ?? "";
  const wa = digits.length >= 10 ? (digits.startsWith("0") ? `234${digits.slice(1)}` : digits) : null;
  const email = a?.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email.trim()) ? a.email.trim() : null;
  const handle = a?.instagram?.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "") || null;
  return {
    whatsapp: wa ? `https://wa.me/${wa}` : null,
    email: email ? `mailto:${email}` : null,
    instagram: handle && /^[\w.]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}/` : null,
    instagramHandle: handle && /^[\w.]{1,30}$/.test(handle) ? `@${handle}` : null,
  };
}
