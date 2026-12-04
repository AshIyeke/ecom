import { expect, test } from "@playwright/test";
import { admin, E2E_EMAIL, inStockProduct, quietCookies } from "./helpers";

test.beforeEach(async ({ page }) => quietCookies(page));

test("browse, filter, add to bag and place a bank-transfer order as a guest", async ({ page }) => {
  // Browse a shelf and filter to in-stock bottles.
  await page.goto("/designer-brands");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const toggle = page.getByText("In stock only").first();
  if (await toggle.isVisible()) {
    await toggle.click();
    await expect(page).toHaveURL(/instock=1/);
  } else {
    await page.goto("/designer-brands?instock=1");
  }
  await expect(page.locator('a[href^="/p/"]').first()).toBeVisible();

  // Product page → add to bag.
  const product = await inStockProduct();
  await page.goto(`/p/${product.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Add to bag" }).first().click();
  await expect(page.getByText(/is in your bag/)).toBeVisible();

  // Bag → checkout.
  await page.goto("/bag");
  await page.getByRole("link", { name: "Checkout" }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  const email = E2E_EMAIL("guest");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#first_name").fill("Test");
  await page.locator("#last_name").fill("Shopper");
  await page.locator("#phone").fill("0803 123 4567");
  await page.locator('input[name="delivery"][value="pickup"]').check({ force: true });
  await page.locator('input[name="payment"][value="bank_transfer"]').check({ force: true });

  const pay = page.getByRole("button", { name: /Pay now/ });
  await expect(pay).toBeEnabled();
  await pay.click();

  // Either the transfer page (Paystack test keys) or a clear error if Paystack is unreachable.
  await page.waitForURL(/\/checkout\/transfer|\/order\//, { timeout: 45_000 });
  const { data: order } = await admin.from("orders").select("number, status, subtotal_ngn, total_ngn, delivery_fee_ngn, order_lines(variant_id, unit_price_ngn, qty)").eq("email", email).single();
  expect(order).toMatchObject({ status: "awaiting_payment", delivery_fee_ngn: 0 });
  // The order was priced on the server from the variant's own price.
  const line = order!.order_lines[0];
  const { data: v } = await admin.from("variants").select("price_ngn, sale_price_ngn").eq("id", line.variant_id!).single();
  expect(line.unit_price_ngn).toBe(v!.sale_price_ngn ?? v!.price_ngn);
  expect(order!.total_ngn).toBe(line.unit_price_ngn * line.qty);
  if (page.url().includes("/checkout/transfer")) await expect(page.getByRole("dialog", { name: "Pay by bank transfer" })).toBeVisible();
});

test("the bag shows the size and price that were chosen", async ({ page }) => {
  const product = await inStockProduct();
  await page.goto(`/p/${product.slug}`);
  const chosen = (await page.locator("#size option:checked").innerText()).replace(/\s+/g, " ");
  const price = chosen.match(/₦[\d,]+/)![0];
  await page.getByRole("button", { name: "Add to bag" }).first().click();
  await expect(page.getByText(/is in your bag/)).toBeVisible();
  await page.goto("/bag");
  await expect(page.getByRole("link", { name: "Bag, 1 item" })).toBeVisible();
  await expect(page.getByText(price).filter({ visible: true }).first()).toBeVisible();
});

test("an unknown URL shows the not-found page", async ({ page }) => {
  const res = await page.goto("/no-such-page-here");
  expect(res?.status()).toBe(404);
});
