import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isCronRequest } from "@/lib/cron/auth";

/** Cancels orders not paid within the hold window and releases their stock. Idempotent. */
async function run(req: Request) {
  if (!isCronRequest(req)) return new NextResponse("Unauthorized", { status: 401 });
  const { data, error } = await supabaseAdmin.rpc("expire_unpaid_orders");
  if (error) {
    console.error("expire_unpaid_orders", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true, cancelled: data });
}

export const GET = run;
export const POST = run;
