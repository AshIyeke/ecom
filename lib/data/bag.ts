import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCatalogue, type ProductView } from "./catalogue";

export const GUEST_COOKIE = "oo_bag";

/**
 * Finds the open cart for this visitor: the signed-in user's cart, else the guest
 * cart named by the httpOnly cookie. Reads go through the service role because
 * guests have no auth.uid(); ownership is decided here, never by the browser.
 */
export async function findOpenCartId(): Promise<string | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) {
    const { data } = await supabaseAdmin
      .from("carts")
      .select("id")
      .eq("user_id", auth.user.id)
      .is("converted_order_id", null)
      .maybeSingle();
    if (data) return data.id;
  }
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!token) return null;
  const { data } = await supabaseAdmin
    .from("carts")
    .select("id")
    .eq("guest_token", token)
    .is("converted_order_id", null)
    .maybeSingle();
  return data?.id ?? null;
}

export async function getBagCount(): Promise<number> {
  const id = await findOpenCartId();
  if (!id) return 0;
  const { data } = await supabaseAdmin.from("cart_lines").select("qty").eq("cart_id", id);
  return (data ?? []).reduce((n, l) => n + l.qty, 0);
}

// ---------------------------------------------------------------------------
// Full bag for the bag page, drawer and checkout. Prices always come from
// quote_cart (SQL), never from the browser.
// ---------------------------------------------------------------------------

export type BagLine = {
  id: string;
  kind: "variant" | "bundle";
  /** The product behind a single-bottle line (for "Save for later"). */
  productId: string | null;
  /** "Extrait de parfum", "Body mist"… */
  detail: string | null;
  /** "Layering set · 10% off" on set lines. */
  tag: string | null;
  variantId: string | null;
  bundleId: string | null;
  qty: number;
  name: string;
  brand: string;
  href: string | null;
  image: string | null;
  sizeMl: number | null;
  isSample: boolean;
  unitPrice: number;
  listUnitPrice: number;
  lineTotal: number;
  items: { name: string; sizeMl: number | null }[];
  maxQty: number;
  problem: string | null;
};

export type Quote = {
  /** Lines at full price, before any set saving. */
  listSubtotal: number;
  subtotal: number;
  discount: number;
  discountCode: string | null;
  discountMessage: string | null;
  deliveryMethod: string | null;
  deliveryFee: number;
  giftWrap: number;
  extras: number;
  total: number;
  vatIncluded: number;
  hasFullBottle: boolean;
  itemCount: number;
};

export type Bag = {
  cartId: string | null;
  lines: BagLine[];
  quote: Quote;
  gift: { wrap?: boolean; message?: string; hide_prices?: boolean; recipient?: { name?: string; phone?: string } };
  freeSamples: string[];
  email: string | null;
  phone: string | null;
  hasProblems: boolean;
};

const TYPE_LABEL: Record<string, string> = { body_mist: "Body mist", hair_mist: "Hair mist", sample: "Sample", set: "Set", gift_box: "Gift box" };

const EMPTY_QUOTE: Quote = {
  listSubtotal: 0, subtotal: 0, discount: 0, discountCode: null, discountMessage: null, deliveryMethod: null, deliveryFee: 0,
  giftWrap: 0, extras: 0, total: 0, vatIncluded: 0, hasFullBottle: false, itemCount: 0,
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function getBag(deliveryMethod: string | null = null): Promise<Bag> {
  const cartId = await findOpenCartId();
  if (!cartId) return { cartId: null, lines: [], quote: EMPTY_QUOTE, gift: {}, freeSamples: [], email: null, phone: null, hasProblems: false };

  const [{ data: cart }, { data: q, error }, catalogue] = await Promise.all([
    supabaseAdmin.from("carts").select("gift, free_samples, discount_code, email, phone").eq("id", cartId).single(),
    supabaseAdmin.rpc("quote_cart", { p_cart_id: cartId, p_delivery_method: deliveryMethod ?? undefined }),
    getCatalogue(),
  ]);
  if (error) throw new Error(`quote_cart: ${error.message}`);
  const quote = q as any;

  const bySlug = new Map<string, ProductView>(catalogue.map((p) => [p.slug, p]));
  const byVariant = new Map<string, { p: ProductView; v: ProductView["variants"][number] }>();
  catalogue.forEach((p) => p.variants.forEach((v) => byVariant.set(v.id, { p, v })));

  const problems: any[] = quote.problems ?? [];
  const problemFor = (lineId: string, variantIds: string[]) => {
    const pr = problems.find((x) => x.line_id === lineId || (x.variant_id && variantIds.includes(x.variant_id)));
    if (!pr) return null;
    if (pr.error === "stock") return pr.available > 0 ? `Only ${pr.available} left. Lower the quantity to continue.` : "Sold out since you added it. Remove it to continue.";
    if (pr.error === "selection_incomplete") return `Choose ${pr.needed} perfumes for this set.`;
    return "No longer available. Remove it to continue.";
  };

  // Lines that failed pricing are not in quote.lines: show them too, so they can be removed.
  const { data: rawLines } = await supabaseAdmin.from("cart_lines").select("id, variant_id, bundle_id, qty").eq("cart_id", cartId).order("created_at");
  const priced = new Map<string, any>((quote.lines ?? []).map((l: any) => [l.line_id, l]));
  const bundleSlugs = [...priced.values()].map((l) => l.bundle_slug).filter(Boolean);
  const { data: bundleRows } = bundleSlugs.length
    ? await supabaseAdmin.from("bundles").select("slug, kind").in("slug", bundleSlugs)
    : { data: [] as { slug: string; kind: string }[] };
  const bundleKind = new Map((bundleRows ?? []).map((b) => [b.slug, b.kind as string]));

  const lines: BagLine[] = (rawLines ?? []).map((raw) => {
    const l = priced.get(raw.id);
    const items: { variant_id: string }[] = l?.items ?? [];
    if (raw.variant_id) {
      const hit = byVariant.get(raw.variant_id);
      const p = hit?.p ?? (l?.product_slug ? bySlug.get(l.product_slug) : undefined);
      return {
        id: raw.id,
        kind: "variant",
        productId: p?.id ?? null,
        detail: p ? (p.type === "perfume" ? p.concentration ?? "Perfume" : TYPE_LABEL[p.type] ?? null) : null,
        tag: null,
        variantId: raw.variant_id,
        bundleId: null,
        qty: raw.qty,
        name: p?.displayName ?? l?.name ?? "Unavailable item",
        brand: p ? (p.shelf === "own" ? "Oud & Origin" : p.brandName) : "",
        href: p ? `/p/${p.slug}` : null,
        image: p?.image?.url ?? null,
        sizeMl: hit?.v.sizeMl ?? (l?.size_ml ? Number(l.size_ml) : null),
        isSample: hit?.v.isSample ?? false,
        unitPrice: l?.unit_price ?? 0,
        listUnitPrice: l?.list_unit_price ?? 0,
        lineTotal: l?.line_total ?? 0,
        items: [],
        maxQty: Math.max(1, Math.min(20, hit?.v.available ?? 1)),
        problem: l ? problemFor(raw.id, [raw.variant_id]) : "No longer available. Remove it to continue.",
      };
    }
    const parts = items.map((i) => byVariant.get(i.variant_id)).filter(Boolean) as { p: ProductView; v: ProductView["variants"][number] }[];
    return {
      id: raw.id,
      kind: "bundle",
      productId: null,
      detail: null,
      tag: (() => {
        const list = l?.list_unit_price ?? 0;
        const pct = list > 0 ? Math.round((1 - (l?.unit_price ?? list) / list) * 100) : 0;
        const kind = bundleKind.get(l?.bundle_slug) ?? "";
        const what = kind === "layering" ? "Layering set" : kind.startsWith("discovery") ? "Discovery set" : kind === "gift_box" ? "Gift box" : "Set";
        return pct > 0 ? `${what} · ${pct}% off` : what;
      })(),
      variantId: null,
      bundleId: raw.bundle_id,
      qty: raw.qty,
      name: l?.name ?? "Set",
      brand: "Set",
      href: l?.bundle_slug ? (bundleKind.get(l.bundle_slug) === "layering" ? `/layering/${l.bundle_slug}` : bundleKind.get(l.bundle_slug)?.startsWith("discovery") ? "/discovery" : null) : null,
      image: parts[0]?.p.image?.url ?? null,
      sizeMl: null,
      isSample: false,
      unitPrice: l?.unit_price ?? 0,
      listUnitPrice: l?.list_unit_price ?? 0,
      lineTotal: l?.line_total ?? 0,
      items: parts.map(({ p, v }) => ({ name: `${p.shelf === "own" ? "" : `${p.brandName} `}${p.displayName}`, sizeMl: v.sizeMl })),
      maxQty: Math.max(1, Math.min(20, ...parts.map(({ v }) => v.available))),
      problem: l ? problemFor(raw.id, items.map((i) => i.variant_id)) : "No longer available. Remove it to continue.",
    };
  });

  return {
    cartId,
    lines,
    quote: {
      listSubtotal: lines.reduce((sum, l) => sum + (l.listUnitPrice || l.unitPrice) * l.qty, 0),
      subtotal: quote.subtotal_ngn ?? 0,
      discount: quote.discount_ngn ?? 0,
      discountCode: cart?.discount_code ?? null,
      discountMessage: cart?.discount_code && !quote.discount?.ok ? quote.discount?.message ?? "That code is not valid." : null,
      deliveryMethod: quote.delivery_method ?? null,
      deliveryFee: quote.delivery_fee_ngn ?? 0,
      giftWrap: quote.gift_wrap_ngn ?? 0,
      extras: quote.extras_ngn ?? 0,
      total: quote.total_ngn ?? 0,
      vatIncluded: quote.vat_included_ngn ?? 0,
      hasFullBottle: !!quote.has_full_bottle,
      itemCount: quote.item_count ?? 0,
    },
    gift: (cart?.gift ?? {}) as Bag["gift"],
    freeSamples: cart?.free_samples ?? [],
    email: cart?.email ?? null,
    phone: cart?.phone ?? null,
    hasProblems: lines.some((l) => l.problem),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Our own perfumes that have a 2 ml sample in stock: the free-sample choices. */
export async function getSampleChoices(): Promise<{ productId: string; name: string; family: string | null; gem: string | null; image: string | null }[]> {
  const catalogue = await getCatalogue();
  return catalogue
    .filter((p) => p.shelf === "own" && p.variants.some((v) => v.isSample && v.stock !== "sold_out"))
    .map((p) => ({ productId: p.id, name: p.displayName, family: p.family?.name ?? null, gem: p.family?.gem ?? null, image: p.image?.url ?? null }));
}
