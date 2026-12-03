// Dev only: send a signed Paystack event to the local webhook.
// npx tsx scripts/simulate-paystack-webhook.mts <reference> <amount_ngn> [event] [--bad-signature] [--id=123]
import { createHmac } from "node:crypto";
process.loadEnvFile(".env.local");

const [reference, amount, evt = "charge.success"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!reference || !amount) {
  console.log("usage: <reference> <amount_ngn> [event] [--bad-signature] [--id=N]");
  process.exit(1);
}
const id = Number(process.argv.find((a) => a.startsWith("--id="))?.slice(5) ?? Date.now());
const body = JSON.stringify({
  event: evt,
  data: { id, reference, amount: Number(amount) * 100, currency: "NGN", channel: "card", status: "success", paid_at: new Date().toISOString() },
});
const key = process.env.PAYSTACK_SECRET_KEY!;
if (!key.startsWith("sk_test_")) throw new Error("Refusing to sign with a live key");
const sig = process.argv.includes("--bad-signature") ? "nope" : createHmac("sha512", key).update(body).digest("hex");
const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const res = await fetch(`${base}/api/webhooks/paystack`, { method: "POST", headers: { "content-type": "application/json", "x-paystack-signature": sig }, body });
console.log(res.status, await res.text());
