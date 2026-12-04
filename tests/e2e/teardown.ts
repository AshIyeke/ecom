import { createClient } from "@supabase/supabase-js";

/** Removes orders, bags and messages made by the e2e run (emails e2e-…@example.com). */
export default async function teardown() {
  process.loadEnvFile(".env.local");
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data: orders } = await admin.from("orders").select("id, number").like("email", "e2e-%@example.com");
  const ids = (orders ?? []).map((o) => o.id);
  if (ids.length) {
    await admin.from("stock_reservations").delete().in("order_id", ids);
    await admin.from("notification_outbox").delete().in("order_id", ids);
    const { error } = await admin.from("orders").delete().in("id", ids);
    if (error) console.error("e2e teardown: orders", error.message);
  }
  await admin.from("notification_outbox").delete().like("to_address", "e2e-%@example.com");
  await admin.from("carts").delete().like("email", "e2e-%@example.com");
  if (ids.length) console.log(`e2e teardown: removed ${ids.length} test orders (${orders!.map((o) => o.number).join(", ")})`);
}
