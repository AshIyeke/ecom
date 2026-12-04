import { execFileSync } from "node:child_process";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

process.loadEnvFile(".env.local");

export const BASE = "http://localhost:3125";

export const admin = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

/** Accept "necessary only" up front so the cookie banner stays out of the way. */
export async function quietCookies(page: Page) {
  await page.context().addCookies([
    { name: "oo_consent", value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false })), url: BASE },
  ]);
}

/** Signs a sample @example.com account in with a dev code (no email sent). */
export async function signIn(page: Page, email: string, next = "/account") {
  const code = execFileSync("npx", ["tsx", "scripts/dev-sign-in-code.mts", email], { encoding: "utf8", shell: true }).trim().split(/\s+/).pop()!;
  await page.context().addCookies([{ name: "oo_signin", value: email, url: `${BASE}/account/sign-in` }]);
  await page.goto(`/account/sign-in/code?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/code/i).first().fill(code);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL((u) => u.pathname === next.split("?")[0], { timeout: 30_000 });
}

/** A published, in-stock full-size bottle to buy. */
export async function inStockProduct() {
  const { data: avail, error } = await admin.from("variant_availability").select("variant_id, available").gt("available", 3).limit(200);
  if (error) throw error;
  const ids = (avail ?? []).map((a) => a.variant_id!);
  const { data, error: e2 } = await admin
    .from("variants")
    .select("id, price_ngn, sale_price_ngn, products!inner(slug, status, type, shelf)")
    .in("id", ids)
    .eq("is_sample", false)
    .eq("status", "published")
    .is("sale_price_ngn", null)
    .eq("products.status", "published")
    .eq("products.type", "perfume")
    .eq("products.shelf", "designer")
    .limit(1)
    .single();
  if (e2) throw e2;
  const product = data.products as unknown as { slug: string };
  return { slug: product.slug, variantId: data.id, price: data.price_ngn };
}

export const E2E_EMAIL = (tag: string) => `e2e-${tag}-${Date.now()}@example.com`;
