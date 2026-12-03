import { after, NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyWebhookSignature } from "@/lib/payments/paystack";
import { processOutbox } from "@/lib/notify/send";

/**
 * Paystack webhook. The only place (with the server-side verify) that marks
 * orders paid. Always answers 200 once the signature is good, so Paystack
 * does not retry events we have recorded; failures are kept in webhook_events.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 });
  }

  let event: { event: string; data: Record<string, unknown> & { id?: number; reference?: string; amount?: number; currency?: string; channel?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const key = `${event.event}:${event.data?.id ?? event.data?.reference ?? "?"}`;
  const { data: logged, error: logErr } = await supabaseAdmin
    .from("webhook_events")
    .insert({ provider: "paystack", event_key: key, event_type: event.event, payload: event as never })
    .select("id")
    .maybeSingle();
  if (logErr) {
    // Unique violation: we have seen this event already.
    if (logErr.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    console.error("webhook log", logErr);
    return NextResponse.json({ error: "log failed" }, { status: 500 });
  }

  let outcome = "ignored";
  let failure: string | null = null;
  try {
    if (event.event === "charge.success" && event.data.reference) {
      const { data, error } = await supabaseAdmin.rpc("mark_order_paid", {
        p_reference: event.data.reference,
        p_amount_ngn: Math.round(Number(event.data.amount ?? 0) / 100),
        p_currency: String(event.data.currency ?? ""),
        p_channel: String(event.data.channel ?? ""),
        p_raw: event.data as never,
      });
      if (error) throw new Error(error.message);
      outcome = String(data);
    } else if (event.event === "refund.processed") {
      const ref = (event.data as { transaction_reference?: string }).transaction_reference;
      if (ref) {
        await supabaseAdmin.from("refunds").update({ status: "processed", processed_at: new Date().toISOString() }).eq("provider_reference", ref);
      }
      outcome = "refund";
    }
  } catch (e) {
    failure = e instanceof Error ? e.message : String(e);
    console.error("webhook", key, failure);
  }

  await supabaseAdmin
    .from("webhook_events")
    .update({ processed_at: new Date().toISOString(), error: failure ?? (outcome === "mismatch" || outcome === "not_found" ? outcome : null) })
    .eq("id", logged!.id);

  // Confirmation and staff emails go out after the response, so Paystack is answered fast.
  if (outcome === "paid" || outcome === "mismatch" || outcome === "late") after(() => processOutbox().catch((e) => console.error("outbox", e)));

  return NextResponse.json({ ok: true, outcome });
}
