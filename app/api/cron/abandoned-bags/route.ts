import { NextResponse } from "next/server";
import { isCronRequest } from "@/lib/cron/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { enqueue, processOutbox } from "@/lib/notify/send";

const IDLE_HOURS = 2;
const GIVE_UP_DAYS = 7;

/**
 * One reminder per bag left for 2 hours, only to shoppers who agreed to
 * marketing (abandoned_bag is a marketing message). Never more than once a bag.
 */
async function run(req: Request) {
  if (!isCronRequest(req)) return new NextResponse("Unauthorized", { status: 401 });
  const now = Date.now();
  const { data: carts, error } = await supabaseAdmin
    .from("carts")
    .select(`id, email, user_id, marketing_consent,
      cart_lines ( qty, bundles ( name ), variants ( size_ml, products ( name, display_name, brand_slug, shelf ) ) )`)
    .is("converted_order_id", null)
    .is("abandoned_notified_at", null)
    .not("email", "is", null)
    .lt("updated_at", new Date(now - IDLE_HOURS * 3600_000).toISOString())
    .gt("updated_at", new Date(now - GIVE_UP_DAYS * 86400_000).toISOString())
    .limit(200);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  let queued = 0;
  for (const c of carts ?? []) {
    if (!c.cart_lines?.length) continue;
    let consent = c.marketing_consent;
    if (!consent && c.user_id) {
      const { data: p } = await supabaseAdmin.from("profiles").select("marketing_consent").eq("id", c.user_id).maybeSingle();
      consent = !!(p?.marketing_consent as { email?: boolean } | null)?.email;
    }
    // Mark it either way so we look at each bag once.
    await supabaseAdmin.from("carts").update({ abandoned_notified_at: new Date().toISOString() }).eq("id", c.id);
    if (!consent) continue;
    const items = c.cart_lines.map((l) => {
      const p = l.variants?.products;
      const name = l.bundles?.name ?? (p ? `${p.shelf === "own" ? "Oud & Origin" : ""} ${p.display_name ?? p.name}`.trim() : "An item");
      return l.qty > 1 ? `${name} × ${l.qty}` : name;
    });
    await enqueue({ template: "abandoned_bag", payload: { cart_id: c.id, items }, email: c.email, userId: c.user_id, dedupe: `abandoned_bag:${c.id}` });
    queued += 1;
  }
  if (queued) await processOutbox({ limit: 50 });
  return NextResponse.json({ ok: true, checked: carts?.length ?? 0, queued });
}

export const GET = run;
export const POST = run;
