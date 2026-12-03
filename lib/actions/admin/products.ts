"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/admin/audit";
import type { AdminFormState } from "@/lib/actions/admin/orders";

const MANAGERS = ["owner", "manager"] as const;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const list = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const naira = (s: string) => (s === "" ? null : Number(s.replace(/[^\d]/g, "")));

function refresh(id: string) {
  updateTag("catalogue");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/admin/products");
}

const detailsSchema = z.object({
  name: z.string().min(1, "Give it a name.").max(120),
  display_name: z.string().max(160).nullable(),
  number: z.string().max(8).nullable(),
  collection: z.string().max(80).nullable(),
  type: z.enum(["perfume", "body_mist", "hair_mist", "sample", "set", "gift_box"]),
  concentration: z.string().max(60).nullable(),
  family_id: z.string().nullable(),
  made_for: z.enum(["everyone", "women", "men"]),
  intensity: z.number().int().min(1).max(3).nullable(),
  key_notes: z.array(z.string().max(40)).max(12),
  occasions: z.array(z.string().max(40)).max(8),
  seasons: z.array(z.string().max(20)).max(4),
  notes: z.object({ top: z.array(z.string()), heart: z.array(z.string()), base: z.array(z.string()) }),
  hook: z.string().max(200).nullable(),
  story: z.string().max(4000).nullable(),
  layering_tip: z.string().max(400).nullable(),
  nose: z.string().max(80).nullable(),
  ingredients: z.string().max(4000).nullable(),
  nafdac_number: z.string().max(40).nullable(),
  seo_title: z.string().max(70, "SEO title: 70 characters at most.").nullable(),
  seo_description: z.string().max(160, "SEO description: 160 characters at most.").nullable(),
  is_new: z.boolean(),
  is_bestseller: z.boolean(),
  bestseller_rank: z.number().int().min(1).max(99).nullable(),
});

export async function saveProductDetails(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...MANAGERS]);
  const id = str(form, "id");
  const n = (k: string) => str(form, k) || null;
  const parsed = detailsSchema.safeParse({
    name: str(form, "name"),
    display_name: n("display_name"),
    number: n("number"),
    collection: n("collection"),
    type: str(form, "type"),
    concentration: n("concentration"),
    family_id: n("family_id"),
    made_for: str(form, "made_for"),
    intensity: str(form, "intensity") ? Number(str(form, "intensity")) : null,
    key_notes: list(str(form, "key_notes")),
    occasions: form.getAll("occasions").map(String),
    seasons: form.getAll("seasons").map(String),
    notes: { top: list(str(form, "notes_top")), heart: list(str(form, "notes_heart")), base: list(str(form, "notes_base")) },
    hook: n("hook"),
    story: n("story"),
    layering_tip: n("layering_tip"),
    nose: n("nose"),
    ingredients: n("ingredients"),
    nafdac_number: n("nafdac_number"),
    seo_title: n("seo_title"),
    seo_description: n("seo_description"),
    is_new: form.get("is_new") === "on",
    is_bestseller: form.get("is_bestseller") === "on",
    bestseller_rank: str(form, "bestseller_rank") ? Number(str(form, "bestseller_rank")) : null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data: before } = await supabaseAdmin.from("products").select("name, status").eq("id", id).maybeSingle();
  if (!before) return { error: "Product not found." };
  const { error } = await supabaseAdmin.from("products").update(parsed.data).eq("id", id);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "product.update", "product", id, { fields: Object.keys(parsed.data) });
  refresh(id);
  return { ok: true, message: "Saved." };
}

/** Publish, unpublish (back to draft) or archive. Publishing needs a price and a photo. */
export async function setProductStatus(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...MANAGERS]);
  const id = str(form, "id");
  const to = str(form, "status") as "draft" | "published" | "archived";
  if (!["draft", "published", "archived"].includes(to)) return { error: "Unknown status." };
  if (to === "published") {
    const { data: p } = await supabaseAdmin.from("products").select("variants(price_ngn, status), product_images(id)").eq("id", id).maybeSingle();
    if (!p?.variants?.some((v) => v.status === "published" && v.price_ngn > 0)) return { error: "Add at least one size with a price before publishing." };
    if (!p.product_images?.length) return { error: "Add a photo before publishing." };
  }
  const { error } = await supabaseAdmin.from("products").update({ status: to, ...(to === "published" ? { published_at: new Date().toISOString() } : {}) }).eq("id", id);
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, `product.${to}`, "product", id);
  refresh(id);
  return { ok: true, message: to === "published" ? "Published: it's on the shop now." : to === "draft" ? "Unpublished." : "Archived." };
}

const variantSchema = z.object({
  price_ngn: z.number().int().min(0).max(50_000_000),
  sale_price_ngn: z.number().int().min(0).nullable(),
  sale_starts_at: z.string().nullable(),
  sale_ends_at: z.string().nullable(),
  cost_ngn: z.number().int().min(0).nullable(),
  reorder_point: z.number().int().min(0).max(1000),
  status: z.enum(["draft", "published", "archived"]),
});

/** One size: price, sale (with dates), cost, reorder point. Price changes are logged with a reason. */
export async function saveVariant(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...MANAGERS]);
  const id = str(form, "variantId");
  if (!str(form, "price")) return { error: "Enter a price." };
  const parsed = variantSchema.safeParse({
    price_ngn: naira(str(form, "price")),
    sale_price_ngn: naira(str(form, "sale")),
    sale_starts_at: str(form, "sale_starts") ? new Date(`${str(form, "sale_starts")}T00:00:00+01:00`).toISOString() : null,
    sale_ends_at: str(form, "sale_ends") ? new Date(`${str(form, "sale_ends")}T23:59:59+01:00`).toISOString() : null,
    cost_ngn: naira(str(form, "cost")),
    reorder_point: Number(str(form, "reorder") || 0),
    status: str(form, "status") || "published",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  if (v.sale_price_ngn != null && v.sale_price_ngn >= v.price_ngn) return { error: "The sale price must be lower than the price." };
  if (v.sale_starts_at && v.sale_ends_at && v.sale_ends_at < v.sale_starts_at) return { error: "The sale ends before it starts." };
  const { data: before } = await supabaseAdmin.from("variants").select("product_id, sku, price_ngn, sale_price_ngn").eq("id", id).maybeSingle();
  if (!before) return { error: "Size not found." };
  const priceMoved = before.price_ngn !== v.price_ngn || before.sale_price_ngn !== v.sale_price_ngn;
  const reason = str(form, "reason").slice(0, 200);
  if (priceMoved && !reason) return { error: "Say why the price changed (it goes in the price log)." };

  const { error } = await supabaseAdmin.from("variants").update(v).eq("id", id);
  if (error) return { error: error.message };
  if (priceMoved) {
    // The trigger logged the change without a person (service role); add who and why.
    const { data: log } = await supabaseAdmin.from("price_changes").select("id").eq("variant_id", id).is("actor_id", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (log) await supabaseAdmin.from("price_changes").update({ actor_id: staff.user.id, reason }).eq("id", log.id);
  }
  await audit({ id: staff.user.id, role: staff.role }, "variant.update", "variant", before.sku, { before: { price: before.price_ngn, sale: before.sale_price_ngn }, after: v, reason: reason || null });
  refresh(before.product_id);
  return { ok: true, message: priceMoved ? "Saved. Price change logged." : "Saved." };
}

export async function addVariant(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...MANAGERS]);
  const productId = str(form, "productId");
  const size = Number(str(form, "size"));
  const price = naira(str(form, "price"));
  if (!size || size < 1 || size > 1000) return { error: "Enter the size in ml." };
  if (!price) return { error: "Enter a price." };
  const { data: p } = await supabaseAdmin.from("products").select("slug").eq("id", productId).maybeSingle();
  if (!p) return { error: "Product not found." };
  const sku = (str(form, "sku") || `${p.slug}-${size}ml`).toUpperCase().replace(/[^A-Z0-9-]/g, "-").slice(0, 60);
  const { error } = await supabaseAdmin.from("variants").insert({ product_id: productId, sku, size_ml: size, price_ngn: price, status: "published", reorder_point: 2 });
  if (error) return { error: error.code === "23505" ? `SKU ${sku} is already used.` : error.message };
  await audit({ id: staff.user.id, role: staff.role }, "variant.create", "variant", sku, { size, price });
  refresh(productId);
  return { ok: true, message: `Added ${size} ml. Stock starts at zero: receive it in Inventory.` };
}

/** Photos: add by URL (uploads come with our own photography), change alt text, reorder, remove. */
export async function saveImages(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...MANAGERS]);
  const productId = str(form, "productId");
  const ids = form.getAll("imageId").map(String);
  for (const [i, imgId] of ids.entries()) {
    if (form.get(`remove-${imgId}`) === "on") {
      await supabaseAdmin.from("product_images").delete().eq("id", imgId).eq("product_id", productId);
      continue;
    }
    await supabaseAdmin
      .from("product_images")
      .update({ alt: str(form, `alt-${imgId}`) || null, sort: Number(str(form, `sort-${imgId}`) || i), is_primary: str(form, "primary") === imgId })
      .eq("id", imgId)
      .eq("product_id", productId);
  }
  const url = str(form, "newUrl");
  if (url) {
    if (!/^https:\/\/\S+$/.test(url)) return { error: "Photo links must start with https://" };
    const { error } = await supabaseAdmin.from("product_images").insert({ product_id: productId, url, alt: str(form, "newAlt") || null, sort: ids.length, credit: str(form, "newCredit") || null });
    if (error) return { error: error.message };
  }
  await audit({ id: staff.user.id, role: staff.role }, "product.images", "product", productId, { added: url || null });
  refresh(productId);
  return { ok: true, message: "Photos saved." };
}

const newSchema = z.object({
  name: z.string().min(1, "Give it a name.").max(120),
  brand_slug: z.string().min(1, "Choose the brand."),
  type: z.enum(["perfume", "body_mist", "hair_mist", "sample", "set", "gift_box"]),
});

export async function createProduct(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const staff = await requireStaff([...MANAGERS]);
  const parsed = newSchema.safeParse({ name: str(form, "name"), brand_slug: str(form, "brand_slug"), type: str(form, "type") || "perfume" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data: brand } = await supabaseAdmin.from("brands").select("slug, default_shelf, is_own").eq("slug", parsed.data.brand_slug).maybeSingle();
  if (!brand) return { error: "Unknown brand." };
  const base = `${brand.is_own ? "" : `${brand.slug}--`}${parsed.data.name}`.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-{3,}/g, "--").slice(0, 80);
  let slug = base;
  for (let i = 2; i < 20; i++) {
    const { data: clash } = await supabaseAdmin.from("products").select("id").eq("slug", slug).maybeSingle();
    if (!clash) break;
    slug = `${base}-${i}`;
  }
  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({ ...parsed.data, slug, shelf: brand.default_shelf, status: "draft", made_for: "everyone", notes: { top: [], heart: [], base: [] } })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await audit({ id: staff.user.id, role: staff.role }, "product.create", "product", data.id, { slug });
  redirect(`/admin/products/${data.id}`);
}
