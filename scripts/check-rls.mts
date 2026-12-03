// Quick check of what an anonymous visitor can read. Run: npx tsx scripts/check-rls.mts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const show = (label: string, { data, error, count }: any) => console.log(label.padEnd(34), error ? `ERROR ${error.message}` : `${count ?? data?.length} rows`);
show("products (public)", await anon.from("products").select("slug", { count: "exact", head: true }));
show("variants price cols", await anon.from("variants").select("sku, price_ngn").limit(3));
show("variants cost_ngn (should fail)", await anon.from("variants").select("cost_ngn").limit(1));
show("availability view", await anon.from("variant_availability").select("variant_id", { count: "exact", head: true }));
show("orders (should be 0)", await anon.from("orders").select("number", { count: "exact", head: true }));
show("profiles (should be 0)", await anon.from("profiles").select("id", { count: "exact", head: true }));
show("payments (should be 0)", await anon.from("payments").select("id", { count: "exact", head: true }));
show("settings public", await anon.from("settings").select("key", { count: "exact", head: true }));
show("staff_alerts setting (0)", await anon.from("settings").select("key").eq("key", "staff_alerts"));
show("search_products rpc", await anon.rpc("search_products", { q: "oud", lim: 5 }));
show("place_order rpc (should fail)", await anon.rpc("expire_unpaid_orders"));
