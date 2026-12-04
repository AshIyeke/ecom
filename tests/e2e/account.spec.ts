import { expect, test } from "@playwright/test";
import { admin, quietCookies, signIn } from "./helpers";

test.beforeEach(async ({ page }) => quietCookies(page));

test("account pages need sign-in", async ({ page }) => {
  await page.goto("/account/orders");
  await expect(page).toHaveURL(/\/account\/sign-in\?next=%2Faccount%2Forders/);
});

test("Ada signs in with a code and sees her orders as designed", async ({ page }) => {
  await signIn(page, "ada@example.com", "/account/orders");
  for (const n of ["OO-10482", "OO-10377", "OO-10291", "OO-10519"]) await expect(page.getByText(n).first()).toBeVisible();

  await page.goto("/account/orders/OO-10482");
  await expect(page.getByText("₦204,200").first()).toBeVisible();
  await expect(page.getByText("₦3,500").first()).toBeVisible();
});

test("Ada starts a return on a delivered order inside the window", async ({ page }) => {
  const { data: ada } = await admin.from("profiles").select("id").eq("email", "ada@example.com").single();
  const since = new Date(Date.now() - 13 * 86_400_000).toISOString();
  const { data: orders } = await admin
    .from("orders")
    .select("id, number")
    .eq("user_id", ada!.id)
    .eq("status", "delivered")
    .gte("delivered_at", since)
    .order("delivered_at", { ascending: false })
    .limit(1);
  test.skip(!orders?.length, "No delivered order of Ada's is inside the return window today.");
  const order = orders![0];

  await signIn(page, "ada@example.com", `/account/returns/new?order=${order.number}`);
  const box = page.locator('input[name="line"]').first();
  if (!(await box.isChecked())) await box.check({ force: true });
  await page.locator('input[name="kind"][value="change_of_mind"]').check({ force: true });
  await page.locator('input[name="method"]').first().check({ force: true });
  await page.locator('input[name="refundTo"][value="store_credit"]').check({ force: true });

  const started = new Date().toISOString();
  let created: string | null = null;
  try {
    await page.getByRole("button", { name: "Send return request" }).click();
    await page.waitForURL(/\/account\/returns\/RT-\d+\?sent=1/, { timeout: 30_000 });
    created = page.url().match(/RT-\d+/)![0];
    await expect(page.getByText(created).first()).toBeVisible();
  } finally {
    // Put the order back as it was so the test can run again.
    const { data: rts } = await admin.from("returns").select("id, number").eq("order_id", order.id).eq("status", "requested");
    for (const rt of rts ?? []) await admin.from("returns").delete().eq("id", rt.id);
    await admin.from("notification_outbox").delete().eq("order_id", order.id).gte("created_at", started);
    await admin.from("notification_outbox").delete().eq("template", "staff_return_requested").gte("created_at", started);
    await admin.from("order_events").delete().eq("order_id", order.id).eq("to_status", "return_requested");
    await admin.from("orders").update({ status: "delivered" }).eq("id", order.id);
  }
});
