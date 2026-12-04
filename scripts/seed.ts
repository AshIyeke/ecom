/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Seeds the OUD & ORIGIN database from catalogue/*.json.
 *
 *   npx tsx scripts/seed.ts              reference data + catalogue + sample data
 *   npx tsx scripts/seed.ts --reference  settings, families, brands, catalogue only (no people or orders)
 *
 * Safe to re-run: everything is upserted by its natural key.
 * Sample people use @example.com addresses and are made up (see catalogue/README.md).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

process.loadEnvFile?.(join(process.cwd(), ".env.local"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (.env.local)");

const db: SupabaseClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const referenceOnly = process.argv.includes("--reference");

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "catalogue", file), "utf8"));
const settingsFile = read("shop-settings.json");
const ownFile = read("own-perfumes.json");
const designerFile = read("designer-products.json");
const sample = read("sample-data.json");

const log = (msg: string) => console.log(`· ${msg}`);
const warn = (msg: string) => console.warn(`! ${msg}`);

async function must<T>(p: PromiseLike<{ data: T; error: any }>, what: string): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

function chunks<T>(arr: T[], size = 200): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const familyIdByName = new Map<string, string>(
  settingsFile.families.map((f: any) => [f.name, f.id]),
);

// Finder tags are not in the data files: derived from concentration and family
// so the quiz works in development. Staff refine them in the product editor.
function intensityFor(concentration: string | null, type: string): number {
  const c = (concentration ?? "").toLowerCase();
  if (type !== "perfume") return 1;
  if (c.includes("extrait") || c.includes("intense") || c === "parfum") return 3;
  return 2;
}
const occasionsByFamily: Record<string, string[]> = {
  "oud-smoky": ["Evenings out", "Special occasions"],
  "warm-spicy": ["Evenings out", "Special occasions", "Office"],
  "fresh-woody": ["Every day", "Office"],
  "sweet-gourmand": ["Every day", "Evenings out"],
  floral: ["Every day", "Office", "Special occasions"],
};

// ---------------------------------------------------------------------------
async function seedSettings() {
  const s = settingsFile;
  const rows: { key: string; value: any; description: string; is_public?: boolean }[] = [
    { key: "store", value: { name: "Oud & Origin", currency: s.currency, city: "Lagos", not_affiliated_line: "We are not affiliated with the brands we stock." }, description: "Store details" },
    { key: "vat", value: s.vat, description: "VAT rate; shelf prices include VAT" },
    { key: "shelves", value: s.shelves, description: "Shelves shown in navigation" },
    { key: "price_bands", value: s.price_bands, description: "Price filter bands" },
    { key: "layering", value: { rule: s.layering_sets.rule, discount: s.layering_sets.discount, sold_out_rule: s.layering_sets.sold_out_rule }, description: "Layering bundle rule (open decision 10)" },
    { key: "discovery_credit", value: s.discovery_credit, description: "Discovery set credit (open decision 12)" },
    { key: "samples", value: s.samples, description: "Free samples per order" },
    { key: "gifting", value: s.gifting, description: "Gift wrap, message, hide prices" },
    { key: "gift_cards", value: s.gift_cards, description: "Gift cards (Phase 2)" },
    { key: "delivery", value: s.delivery, description: "Delivery methods, fees and cut-off (open decisions 7 and 8)" },
    { key: "payments", value: s.payments, description: "Payment methods and provider (open decision 4)" },
    { key: "returns", value: s.returns, description: "Return rules (open decision 9)" },
    { key: "orders", value: s.orders, description: "Order numbers, statuses, low stock threshold" },
    { key: "loyalty", value: { ...s.loyalty, enabled: false }, description: "Loyalty (open decision 18; off at launch)" },
    { key: "atelier", value: s.atelier, description: "Atelier hours, consultation and engraving" },
    { key: "finder", value: s.finder, description: "Fragrance Finder questions" },
    { key: "newsletter", value: s.newsletter, description: "Newsletter cadence" },
    { key: "sign_in", value: s.sign_in, description: "Sign-in code expiry and tries" },
    { key: "maintenance", value: { enabled: false, message: "We are making a few changes. Back shortly." }, description: "Maintenance mode" },
    {
      key: "staff_alerts",
      value: { emails: (process.env.EMAIL_STAFF_TO ?? "owner@example.com").split(",").map((e) => e.trim()).filter(Boolean) },
      description: "Where staff alerts go",
      is_public: false,
    },
  ];
  await must(db.from("settings").upsert(rows.map((r) => ({ is_public: true, ...r })), { onConflict: "key" }), "settings");
  log(`settings: ${rows.length}`);

  await must(
    db.from("families").upsert(
      s.families.map((f: any, i: number) => ({ id: f.id, name: f.name, gem: f.gem, sort: i })),
      { onConflict: "id" },
    ),
    "families",
  );
  log(`families: ${s.families.length}`);

  await must(
    db.from("content_blocks").upsert(
      [
        { key: "announcement", value: { items: ["Same-day delivery across Lagos", "Two free samples with every order"] } },
        { key: "footer", value: { payment_line: "Pay by card, bank transfer or USSD", credits: "Photography: brand packshots and stand-in photos used for development only." } },
      ],
      { onConflict: "key" },
    ),
    "content_blocks",
  );
}

// ---------------------------------------------------------------------------
async function seedBrands() {
  const extra = new Map<string, any>(designerFile.brands.map((b: any) => [b.slug, b]));
  const rows = settingsFile.brands.map((b: any) => ({
    slug: b.slug,
    name: b.name,
    country: b.country ?? null,
    founded: b.founded ?? null,
    founded_note: b.note ?? null,
    is_own: b.shelf === "own",
    default_shelf: b.shelf === "own" ? "own" : "designer",
  }));
  for (const [slug, b] of extra) {
    if (!rows.find((r: any) => r.slug === slug)) rows.push({ slug, name: b.name, is_own: false, default_shelf: "designer" });
  }
  await must(db.from("brands").upsert(rows, { onConflict: "slug" }), "brands");
  log(`brands: ${rows.length}`);
}

async function seedHarvests() {
  const rows = ownFile.harvests.map((h: any) => ({
    id: h.id,
    batch: h.batch,
    region: h.region,
    country: h.country,
    harvest_year: h.harvest_year,
    rested_years: h.rested_years,
    bottles: h.bottles,
    grower: h.grower ?? null,
    status: h.status,
    bottling_year: h.status === "resting" ? 2027 : null,
    open_question: h.open_question ?? h.note ?? null,
  }));
  await must(db.from("harvests").upsert(rows, { onConflict: "id" }), "harvests");
  log(`harvests: ${rows.length}`);
}

// ---------------------------------------------------------------------------
type VariantIn = { sku: string; size_ml: number | null; price_ngn: number; list_price?: number; list_currency?: string; stock_qty: number; is_sample?: boolean };

const productIdBySlug = new Map<string, string>();
const variantIdBySku = new Map<string, string>();

async function upsertProducts(products: any[], images: { slug: string; url: string; credit?: string }[]) {
  for (const batch of chunks(products, 100)) {
    const saved = await must(
      db.from("products").upsert(batch, { onConflict: "slug" }).select("id, slug"),
      "products",
    );
    for (const p of saved as any[]) productIdBySlug.set(p.slug, p.id);
  }
  if (images.length) {
    const ids = images.map((i) => productIdBySlug.get(i.slug)).filter(Boolean) as string[];
    await must(db.from("product_images").delete().in("product_id", ids), "clear images");
    await must(
      db.from("product_images").insert(
        images.map((i) => ({ product_id: productIdBySlug.get(i.slug), url: i.url, credit: i.credit ?? null, is_primary: true, sort: 0 })),
      ),
      "product_images",
    );
  }
}

async function upsertVariants(rows: (VariantIn & { slug: string })[]) {
  const payload = rows.map((v, i) => ({
    product_id: productIdBySlug.get(v.slug),
    sku: v.sku,
    size_ml: v.size_ml,
    label: v.is_sample ? `${v.size_ml} ml sample` : v.size_ml ? `${v.size_ml} ml` : null,
    price_ngn: v.price_ngn,
    list_price: v.list_price ?? null,
    list_currency: v.list_currency ?? null,
    is_sample: !!v.is_sample,
    sort: i,
  }));
  for (const batch of chunks(payload)) {
    const saved = await must(db.from("variants").upsert(batch, { onConflict: "sku" }).select("id, sku"), "variants");
    for (const v of saved as any[]) variantIdBySku.set(v.sku, v.id);
  }

  // Stock: one 'count' movement per variant to bring the warehouse to the file's quantity.
  const ids = rows.map((r) => variantIdBySku.get(r.sku)!).filter(Boolean);
  const levels = new Map<string, number>();
  for (const batch of chunks(ids)) {
    const data = await must(db.from("stock_levels").select("variant_id, on_hand").eq("location_id", "warehouse").in("variant_id", batch), "stock_levels");
    for (const l of data as any[]) levels.set(l.variant_id, l.on_hand);
  }
  const moves = rows
    .map((r) => {
      const id = variantIdBySku.get(r.sku)!;
      const diff = r.stock_qty - (levels.get(id) ?? 0);
      return diff === 0 ? null : { variant_id: id, location_id: "warehouse", qty: diff, reason: "count", note: "Seed from catalogue" };
    })
    .filter(Boolean);
  for (const batch of chunks(moves as any[])) await must(db.from("stock_movements").insert(batch), "stock_movements");
}

async function seedOwnPerfumes() {
  const products = ownFile.products.map((p: any) => {
    const family = familyIdByName.get(p.family) ?? null;
    return {
      slug: p.id,
      shelf: "own",
      brand_slug: "oud-and-origin",
      name: p.name,
      number: p.number,
      display_name: p.display_name,
      type: p.type,
      concentration: p.concentration,
      family_id: family,
      key_notes: p.key_notes,
      notes_source: p.notes_source,
      nose: p.nose,
      story: p.story,
      harvest_id: p.harvest_id,
      made_for: "everyone",
      intensity: intensityFor(p.concentration, p.type),
      occasions: family ? occasionsByFamily[family] : [],
      status: "published",
      data_source: "Figma designs",
      published_at: new Date().toISOString(),
    };
  });
  // Stand-in bottle photos from the Figma file (public/images/products/<slug>.jpg) until real ones are shot.
  await upsertProducts(
    products,
    ownFile.products.map((p: any) => ({ slug: p.id, url: `/images/products/${p.id}.jpg`, credit: "Design stand-in (Figma)" })),
  );
  await upsertVariants(ownFile.products.flatMap((p: any) => p.variants.map((v: any) => ({ ...v, slug: p.id }))));
  log(`own perfumes: ${products.length}`);
}

// The designs win over the data file (handoff doc): products drawn in Figma use
// the designs' prices. Kayali mist size is an open item (designs 250 ml, brand 125 ml).
const DESIGN_PRICES: Record<string, { size_ml?: number; price_ngn: number; set_size_ml?: number }[]> = {
  "creed--aventus": [{ size_ml: 100, price_ngn: 420000 }],
  "byredo--bal-dafrique": [{ size_ml: 100, price_ngn: 310000 }],
  "parfums-de-marly--layton": [{ size_ml: 125, price_ngn: 295000 }],
  "tom-ford--oud-wood": [{ size_ml: 50, price_ngn: 330000 }],
  "kayali--vanilla-28--body-mist": [{ price_ngn: 38000, set_size_ml: 250 }],
  "kayali--lovefest-burning-cherry-48--body-mist": [{ price_ngn: 38000, set_size_ml: 250 }],
};
function applyDesignPrices() {
  for (const [slug, overrides] of Object.entries(DESIGN_PRICES)) {
    const p = designerFile.products.find((x: any) => x.id === slug);
    if (!p) { warn(`design price: ${slug} not in data file`); continue; }
    for (const o of overrides) {
      const v = o.size_ml ? p.variants.find((x: any) => x.size_ml === o.size_ml) : p.variants[0];
      if (!v) { warn(`design price: ${slug} has no ${o.size_ml} ml`); continue; }
      v.price_ngn = o.price_ngn;
      if (o.set_size_ml) v.size_ml = o.set_size_ml;
    }
    p.price_source = "Figma designs";
  }
}

async function seedDesigner() {
  applyDesignPrices();
  const products = designerFile.products.map((p: any) => {
    const family = familyIdByName.get(p.family) ?? null;
    return {
      slug: p.id,
      shelf: "designer",
      brand_slug: p.brand_slug,
      name: p.name,
      collection: p.collection,
      type: p.type,
      concentration: p.concentration,
      family_id: family,
      key_notes: p.key_notes ?? [],
      notes_source: p.notes_source,
      made_for: p.made_for ?? "everyone",
      intensity: intensityFor(p.concentration, p.type),
      occasions: family ? occasionsByFamily[family] : [],
      official_url: p.official_url,
      data_source: p.data_source,
      price_source: p.price_source ?? null,
      status: "published",
      published_at: new Date().toISOString(),
    };
  });
  const images = designerFile.products
    .filter((p: any) => p.image_url)
    .map((p: any) => ({ slug: p.id, url: p.image_url, credit: `${p.brand} (brand site, development only)` }));
  await upsertProducts(products, images);
  await upsertVariants(designerFile.products.flatMap((p: any) => p.variants.map((v: any) => ({ ...v, slug: p.id }))));
  log(`designer products: ${products.length} (${images.length} images)`);
}

// ---------------------------------------------------------------------------
// "Kayali Vanilla | 28" → the Kayali body mist of that name.
function findMistSlug(label: string): string | undefined {
  const name = label.replace(/^Kayali\s+/i, "").trim().toLowerCase();
  return designerFile.products.find(
    (p: any) => p.brand === "Kayali" && p.type === "body_mist" && p.name.toLowerCase().endsWith(name),
  )?.id;
}
function firstFullVariant(slug: string): string | undefined {
  const all = [...ownFile.products, ...designerFile.products].find((p: any) => p.id === slug);
  const v = all?.variants.find((x: any) => !x.is_sample) ?? all?.variants[0];
  return v ? variantIdBySku.get(v.sku) : undefined;
}
function sampleVariant(slug: string): string | undefined {
  const p = ownFile.products.find((x: any) => x.id === slug);
  const v = p?.variants.find((x: any) => x.is_sample);
  return v ? variantIdBySku.get(v.sku) : undefined;
}

const bundleIdBySlug = new Map<string, string>();

async function seedBundles() {
  const l = settingsFile.layering_sets;
  const mists = [...new Set(l.sets.map((s: any) => findMistSlug(s.mist)))].filter(Boolean) as string[];
  const bundles: any[] = l.sets.map((s: any, i: number) => ({
    slug: s.id,
    kind: "layering",
    name: s.name,
    discount_pct: l.discount * 100,
    price_status: null,
    sort: i,
    status: "published",
  }));
  for (const d of settingsFile.discovery_sets) {
    bundles.push({
      slug: d.id,
      kind: d.id === "pick-five" ? "discovery_pick" : "discovery_fixed",
      name: d.name,
      fixed_price_ngn: d.price_ngn,
      vials: d.vials,
      vial_ml: d.vial_ml,
      credit_ngn: d.price_ngn,
      credit_days: settingsFile.discovery_credit.window_days,
      contents_note: d.contents,
      price_status: d.status ?? null,
      status: "published",
      sort: bundles.length,
    });
  }
  const saved = await must(db.from("bundles").upsert(bundles, { onConflict: "slug" }).select("id, slug"), "bundles");
  for (const b of saved as any[]) bundleIdBySlug.set(b.slug, b.id);
  await must(db.from("bundle_items").delete().in("bundle_id", [...bundleIdBySlug.values()]), "clear bundle items");

  const items: any[] = [];
  for (const s of l.sets) {
    const bundle_id = bundleIdBySlug.get(s.id);
    const mistSlug = findMistSlug(s.mist);
    if (!mistSlug) { warn(`layering ${s.id}: mist "${s.mist}" not found`); continue; }
    items.push({ bundle_id, variant_id: firstFullVariant(mistSlug), role: "mist", sort: 0 });
    items.push({ bundle_id, variant_id: firstFullVariant(s.perfume), role: "perfume", sort: 1 });
    for (const other of mists.filter((m) => m !== mistSlug)) {
      items.push({ bundle_id, variant_id: firstFullVariant(other), role: "alternate_mist", sort: 2 });
    }
  }
  const house = bundleIdBySlug.get("house-set");
  ownFile.products.forEach((p: any, i: number) => {
    const v = sampleVariant(p.id);
    if (house && v) items.push({ bundle_id: house, variant_id: v, role: "vial", sort: i });
  });
  await must(db.from("bundle_items").insert(items.filter((i) => i.variant_id && i.bundle_id)), "bundle_items");

  // Layering pairs for "Layer it with" on product pages.
  const pairs: any[] = [];
  for (const s of l.sets) {
    const mist = productIdBySlug.get(findMistSlug(s.mist) ?? "");
    const perfume = productIdBySlug.get(s.perfume);
    if (mist && perfume) {
      pairs.push({ product_id: perfume, pairs_with: mist }, { product_id: mist, pairs_with: perfume });
    }
  }
  if (pairs.length) await must(db.from("layering_pairs").upsert(pairs, { onConflict: "product_id,pairs_with" }), "layering_pairs");

  // Check the data file's set prices against our pricing.
  for (const s of l.sets) {
    const mist = designerFile.products.find((p: any) => p.id === findMistSlug(s.mist));
    const perfume = ownFile.products.find((p: any) => p.id === s.perfume);
    const was = (mist?.variants[0]?.price_ngn ?? 0) + (perfume?.variants.find((v: any) => !v.is_sample)?.price_ngn ?? 0);
    const price = Math.round(was * (1 - l.discount));
    if (was !== s.was_ngn || price !== s.price_ngn) warn(`layering ${s.id}: computed ${price}/${was}, file says ${s.price_ngn}/${s.was_ngn}`);
  }
  log(`bundles: ${bundles.length}, items: ${items.length}`);
}

async function seedCollections() {
  const resolve = (label: string): string | undefined => {
    if (productIdBySlug.has(label)) return label;
    const mist = findMistSlug(label);
    if (mist) return mist;
    const [brand, name] = label.split("|").map((x) => x.trim());
    return designerFile.products.find((p: any) => p.brand === brand && p.name === name)?.id;
  };
  for (const [i, c] of settingsFile.collections.entries()) {
    const lead = c.lead ? resolve(c.lead) : undefined;
    const saved = await must(
      db.from("collections").upsert(
        {
          slug: c.id,
          name: c.name,
          lead_product_id: lead ? productIdBySlug.get(lead) : null,
          ends_at: c.ends ? `${c.ends}T23:59:59+01:00` : null,
          limited: !!c.ends,
          target_size: c.size ?? null,
          status: c.picks ? "published" : "draft",
          sort: i,
        },
        { onConflict: "slug" },
      ).select("id").single(),
      "collections",
    );
    const id = (saved as any).id;
    const picks = [lead, ...(c.picks ?? []).map(resolve)].filter(Boolean) as string[];
    await must(db.from("collection_items").delete().eq("collection_id", id), "clear collection items");
    if (picks.length) {
      await must(
        db.from("collection_items").insert([...new Set(picks)].map((slug, sort) => ({ collection_id: id, product_id: productIdBySlug.get(slug), sort }))),
        "collection_items",
      );
    }
  }
  log(`collections: ${settingsFile.collections.length}`);
}

// ---------------------------------------------------------------------------
// Sample people and orders
// ---------------------------------------------------------------------------
const userIdByCustomer = new Map<string, string>();

async function ensureUser(email: string, meta: Record<string, unknown>): Promise<string> {
  const existing = await findUserByEmail(email);
  if (existing) return existing;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: meta });
  if (error) throw new Error(`createUser ${email}: ${error.message}`);
  return data.user.id;
}

let userCache: Map<string, string> | null = null;
async function findUserByEmail(email: string): Promise<string | undefined> {
  if (!userCache) {
    userCache = new Map();
    for (let page = 1; ; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      for (const u of data.users) if (u.email) userCache.set(u.email.toLowerCase(), u.id);
      if (data.users.length < 1000) break;
    }
  }
  return userCache.get(email.toLowerCase());
}

async function seedCustomers() {
  for (const c of sample.customers) {
    const id = await ensureUser(c.email, { full_name: `${c.first_name} ${c.last_name}`, first_name: c.first_name });
    userIdByCustomer.set(c.id, id);
    await must(
      db.from("profiles").update({
        customer_number: c.id,
        first_name: c.first_name,
        last_name: c.last_name,
        name: `${c.first_name} ${c.last_name}`,
        full_name: `${c.first_name} ${c.last_name}`,
        email: c.email,
        phone: null, // sample data keeps only the last 4 digits
        staff_notes: c.phone_last4 ? `Sample data: phone ends ${c.phone_last4}` : null,
        marketing_consent: { email: !!c.consent?.email_offers, sms: false, whatsapp: false },
        order_updates: { email: true, sms: !!c.consent?.order_updates_sms, whatsapp: !!c.consent?.order_updates_whatsapp },
        scent_profile: c.scent_profile ?? null,
        loyalty_points: c.loyalty_points ?? 0,
        created_at: c.created ? `${c.created}T10:00:00+01:00` : undefined,
      }).eq("id", id),
      `profile ${c.id}`,
    );

    await must(db.from("addresses").delete().eq("user_id", id), "clear addresses");
    if (c.addresses?.length) {
      await must(
        db.from("addresses").insert(
          c.addresses.map((a: any) => ({
            user_id: id,
            label: a.label,
            street: a.street,
            area: a.district,
            state: a.state,
            country: a.country,
            zone: a.zone,
            is_default: !!a.default,
          })),
        ),
        "addresses",
      );
    }

    await must(db.from("wishlist_items").delete().eq("user_id", id), "clear wishlist");
    const wish = (c.wishlist ?? []).map((slug: string) => productIdBySlug.get(slug)).filter(Boolean);
    if (wish.length) await must(db.from("wishlist_items").insert(wish.map((product_id: string) => ({ user_id: id, product_id }))), "wishlist");

    await must(db.from("stock_alerts").delete().eq("user_id", id), "clear alerts");
    const alerts = (c.alerts ?? []).filter((a: any) => productIdBySlug.has(a.product));
    if (alerts.length) {
      await must(
        db.from("stock_alerts").insert(
          alerts.map((a: any) => ({ user_id: id, email: c.email, product_id: productIdBySlug.get(a.product), channel: a.channel, created_at: `${a.created}T09:00:00+01:00` })),
        ),
        "alerts",
      );
    }

    if (c.consent) {
      await must(db.from("consent_log").delete().eq("user_id", id).eq("source", "seed"), "clear consent");
      await must(
        db.from("consent_log").insert([
          { user_id: id, email: c.email, channel: "email", purpose: "marketing", granted: !!c.consent.email_offers, source: "seed" },
          { user_id: id, email: c.email, channel: "sms", purpose: "order_updates", granted: !!c.consent.order_updates_sms, source: "seed" },
          { user_id: id, email: c.email, channel: "whatsapp", purpose: "order_updates", granted: !!c.consent.order_updates_whatsapp, source: "seed" },
        ]),
        "consent_log",
      );
    }
  }
  log(`customers: ${sample.customers.length}`);
}

async function seedStaff() {
  for (const s of sample.staff) {
    const id = await ensureUser(s.email, { full_name: s.name });
    await must(db.rpc("set_staff_role", { p_user_id: id, p_role: s.role }), `staff role ${s.email}`);
  }
  log(`staff: ${sample.staff.length}`);
}

const orderIdByNumber = new Map<string, string>();
const lineIdBySku = new Map<string, string>(); // `${order}:${sku}` → order_line id

function at(date: string, hhmm: string): string {
  return `${date.slice(0, 10)}T${hhmm}:00+01:00`;
}

async function seedOrders() {
  const customers = new Map<string, any>(sample.customers.map((c: any) => [c.id, c]));
  for (const o of sample.orders) {
    const c = customers.get(o.customer_id);
    const addr = c?.addresses?.find((a: any) => a.default) ?? c?.addresses?.[0];
    const history: [string, string][] = o.history ?? [];
    const timeOf = (status: string) => {
      const h = history.find(([s]) => s === status);
      return h ? at(o.placed, h[1]) : null;
    };
    const paidAt = timeOf("paid") ?? (["awaiting_payment", "cancelled"].includes(o.status) && !o.refund ? null : o.placed);
    // Explicit date first, then the history's "delivered" step, then a day after placing for orders past delivery.
    const wasDelivered = ["delivered", "return_requested", "returned", "refunded"].includes(o.status);
    const deliveredAt = o.delivered
      ? (o.delivered.length > 10 ? o.delivered : `${o.delivered}T16:00:00+01:00`)
      : timeOf("delivered") ?? (wasDelivered ? new Date(new Date(o.placed).getTime() + 86_400_000).toISOString() : null);

    const row = {
      number: o.number,
      user_id: userIdByCustomer.get(o.customer_id) ?? null,
      email: c?.email ?? `${o.customer_id}@example.com`,
      first_name: c?.first_name ?? null,
      last_name: c?.last_name ?? null,
      status: o.status,
      subtotal_ngn: o.subtotal_ngn,
      discount_ngn: o.discount_ngn ?? 0,
      delivery_fee_ngn: o.delivery_fee_ngn ?? 0,
      total_ngn: o.total_ngn,
      vat_included_ngn: o.vat_included_ngn ?? 0,
      delivery_method: o.delivery_method,
      delivery_zone: addr?.zone ?? o.delivery_method,
      delivery_window: o.delivery_window ?? null,
      address: o.delivery_method === "pickup" || !addr ? null : { street: addr.street, area: addr.district, state: addr.state, country: addr.country, zone: addr.zone },
      free_samples: o.free_samples ?? [],
      payment_method: o.payment_method,
      payment_reference: paidAt ? `SEED-${o.number}` : null,
      whatsapp_updates: !!c?.consent?.order_updates_whatsapp,
      sms_updates: !!c?.consent?.order_updates_sms,
      staff_notes: o.note ?? null,
      placed_at: o.placed,
      paid_at: paidAt,
      packed_at: timeOf("packed"),
      dispatched_at: timeOf("with_rider"),
      delivered_at: deliveredAt,
      cancelled_at: o.status === "cancelled" || o.refund ? o.placed : null,
      expires_at: null, // seeded orders never auto-cancel
      source: "web",
    };
    const saved = await must(db.from("orders").upsert(row, { onConflict: "number" }).select("id").single(), `order ${o.number}`);
    const orderId = (saved as any).id;
    orderIdByNumber.set(o.number, orderId);

    await must(db.from("order_lines").delete().eq("order_id", orderId), "clear lines");
    for (const l of o.lines) {
      const [prefix, ref] = l.product_id.includes(":") ? l.product_id.split(":") : [null, l.product_id];
      const bundleId = prefix ? bundleIdBySlug.get(ref) : null;
      const line = await must(
        db.from("order_lines").insert({
          order_id: orderId,
          variant_id: prefix ? null : variantIdBySku.get(l.sku) ?? null,
          bundle_id: bundleId ?? null,
          product_slug: ref,
          sku: l.sku,
          name: l.name,
          size_ml: l.size_ml,
          unit_price_ngn: l.unit_price_ngn,
          list_unit_price_ngn: l.unit_price_ngn,
          qty: l.qty,
          line_total_ngn: l.line_total_ngn,
        }).select("id").single(),
        `line ${o.number} ${l.sku}`,
      );
      lineIdBySku.set(`${o.number}:${l.sku}`, (line as any).id);
    }
    for (const slug of o.free_samples ?? []) {
      const p = ownFile.products.find((x: any) => x.id === slug);
      const v = p?.variants.find((x: any) => x.is_sample);
      if (!v) continue;
      await must(
        db.from("order_lines").insert({
          order_id: orderId, variant_id: variantIdBySku.get(v.sku), product_slug: slug, sku: v.sku,
          name: `${p.display_name} (free sample)`, size_ml: v.size_ml, unit_price_ngn: 0, list_unit_price_ngn: 0,
          qty: 1, line_total_ngn: 0, is_free_sample: true,
        }),
        "free sample line",
      );
    }

    await must(db.from("order_events").delete().eq("order_id", orderId), "clear events");
    const events: any[] = [{ order_id: orderId, to_status: "awaiting_payment", note: "Order placed", actor_kind: "customer", created_at: o.placed }];
    let prev = "awaiting_payment";
    for (const [s, hhmm] of history) {
      events.push({ order_id: orderId, from_status: prev, to_status: s, actor_kind: s === "paid" ? "gateway" : "staff", created_at: at(o.placed, hhmm) });
      prev = s;
    }
    if (prev !== o.status) {
      events.push({ order_id: orderId, from_status: prev, to_status: o.status, actor_kind: "system", created_at: deliveredAt ?? o.placed });
    }
    await must(db.from("order_events").insert(events), "order_events");

    await must(db.from("deliveries").delete().eq("order_id", orderId), "clear deliveries");
    if (o.rider_first_name || ["with_rider", "delivered"].includes(o.status)) {
      await must(
        db.from("deliveries").insert({
          order_id: orderId, method: o.delivery_method, rider_first_name: o.rider_first_name ?? null,
          dispatched_at: timeOf("with_rider"), delivered_at: deliveredAt, attempts: o.rider_first_name || deliveredAt ? 1 : 0,
        }),
        "deliveries",
      );
    }

    await must(db.from("payments").delete().eq("order_id", orderId), "clear payments");
    if (paidAt) {
      await must(
        db.from("payments").insert({
          order_id: orderId, provider: "paystack", reference: `SEED-${o.number}`, channel: o.payment_method,
          amount_ngn: o.total_ngn, status: "success", verified_at: paidAt, created_at: o.placed,
        }),
        "payments",
      );
    }

    await must(db.from("refunds").delete().eq("order_id", orderId).is("return_id", null), "clear refunds");
    if (o.refund) {
      await must(
        db.from("refunds").insert({
          order_id: orderId, amount_ngn: o.total_ngn, destination: o.refund.to === "store_credit" ? "store_credit" : "card",
          status: o.status === "refunded" ? "processed" : "pending", working_days: o.refund.working_days, reason: "Order cancelled",
        }),
        "refunds",
      );
    }
  }

  const max = Math.max(...sample.orders.map((o: any) => Number(o.number.replace(/\D/g, ""))));
  log(`orders: ${sample.orders.length} (highest ${max}; new orders start at OO-10600)`);
}

async function seedReturns() {
  for (const r of sample.returns) {
    const orderId = orderIdByNumber.get(r.order);
    if (!orderId) { warn(`return ${r.id}: order ${r.order} not found`); continue; }
    const customer = sample.customers.find((c: any) => c.id === r.customer_id);
    const saved = await must(
      db.from("returns").upsert({
        number: r.id,
        order_id: orderId,
        user_id: userIdByCustomer.get(r.customer_id) ?? null,
        email: customer?.email ?? null,
        reason: r.reason,
        kind: "change_of_mind",
        condition: r.condition,
        method: r.method,
        refund_to: r.refund_to === "store_credit" ? "store_credit" : "card",
        status: r.status,
        drop_off_by: r.drop_off_by,
        refund_ngn: r.refund_ngn,
        requested_at: r.requested,
        approved_at: r.approved ?? null,
      }, { onConflict: "number" }).select("id").single(),
      `return ${r.id}`,
    );
    const id = (saved as any).id;
    await must(db.from("return_lines").delete().eq("return_id", id), "clear return lines");
    const lines = r.lines.map((sku: string) => lineIdBySku.get(`${r.order}:${sku}`)).filter(Boolean);
    if (lines.length) await must(db.from("return_lines").insert(lines.map((order_line_id: string) => ({ return_id: id, order_line_id, qty: 1 }))), "return_lines");
    await must(db.from("return_events").delete().eq("return_id", id), "clear return events");
    await must(
      db.from("return_events").insert([
        { return_id: id, to_status: "requested", created_at: r.requested },
        ...(r.approved ? [{ return_id: id, from_status: "requested", to_status: "approved", created_at: r.approved }] : []),
      ]),
      "return_events",
    );
  }
  log(`returns: ${sample.returns.length}`);
}

async function seedCodesCardsReviews() {
  const codes = sample.promo_codes.map((p: any) => ({
    code: p.code.toUpperCase(),
    type: p.type,
    value: p.value_ngn,
    min_order_ngn: p.min_order_ngn ?? null,
    ends_at: p.expires ? `${p.expires}T23:59:59+01:00` : null,
    origin_order_id: p.order ? orderIdByNumber.get(p.order) ?? null : null,
    user_id: p.order ? (() => {
      const o = sample.orders.find((x: any) => x.number === p.order);
      return o ? userIdByCustomer.get(o.customer_id) ?? null : null;
    })() : null,
    max_uses: p.type === "discovery_credit" ? 1 : null,
    note: p.note ?? null,
  }));
  await must(db.from("discount_codes").upsert(codes, { onConflict: "code" }), "discount_codes");

  const cards = sample.gift_cards.map((g: any) => ({
    code: g.code, amount_ngn: g.amount_ngn, balance_ngn: g.balance_ngn, design: g.design,
    recipient_email: g.recipient_email ?? null, send_on: g.send_on ?? null, status: g.status,
  }));
  await must(db.from("gift_cards").upsert(cards, { onConflict: "code" }), "gift_cards");

  const reviews = sample.reviews
    .filter((r: any) => productIdBySlug.has(r.product))
    .map((r: any) => {
      const c = sample.customers.find((x: any) => x.id === r.customer_id);
      return {
        product_id: productIdBySlug.get(r.product),
        user_id: userIdByCustomer.get(r.customer_id) ?? null,
        author_name: c ? `${c.first_name} ${c.last_name[0]}.` : null,
        verified: !!r.verified,
        stars: r.stars,
        longevity: r.longevity ?? null,
        projection: r.projection ?? null,
        body: r.text,
        status: r.status,
      };
    });
  if (reviews.length) await must(db.from("reviews").upsert(reviews, { onConflict: "product_id,user_id" }), "reviews");
  log(`codes: ${codes.length}, gift cards: ${cards.length}, reviews: ${reviews.length}`);
}

// Bestsellers from the sample orders (ranked by units sold).
async function markBestsellers() {
  const units = new Map<string, number>();
  for (const o of sample.orders) for (const l of o.lines) {
    if (l.product_id.includes(":")) continue;
    units.set(l.product_id, (units.get(l.product_id) ?? 0) + l.qty);
  }
  const top = [...units.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  await must(db.from("products").update({ is_bestseller: false, bestseller_rank: null }).neq("slug", ""), "reset bestsellers");
  for (const [i, [slug]] of top.entries()) {
    await must(db.from("products").update({ is_bestseller: true, bestseller_rank: i + 1 }).eq("slug", slug), "bestseller");
  }
  log(`bestsellers: ${top.length}`);
}

// ---------------------------------------------------------------------------
async function main() {
  const startedAt = new Date().toISOString();
  console.log(`Seeding ${url} ${referenceOnly ? "(reference only)" : "(with sample data)"}`);
  await seedSettings();
  await seedBrands();
  await seedHarvests();
  await seedOwnPerfumes();
  await seedDesigner();
  await seedBundles();
  await seedCollections();
  if (!referenceOnly) {
    await seedCustomers();
    await seedStaff();
    await seedOrders();
    await seedReturns();
    await seedCodesCardsReviews();
    await markBestsellers();
  }
  // Loading stock fires low-stock / back-in-stock triggers; those are not real events.
  await must(db.from("notification_outbox").delete().gte("created_at", startedAt), "clear seed notifications");
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
