import { NextResponse } from "next/server";
import { isCronRequest } from "@/lib/cron/auth";
import { processOutbox } from "@/lib/notify/send";

/** Sweeps the outbox: scheduled messages (reviews, follow-ups) and retries. */
async function run(req: Request) {
  if (!isCronRequest(req)) return new NextResponse("Unauthorized", { status: 401 });
  const results = await processOutbox({ limit: 100 });
  const count = (s: string) => results.filter((r) => r.status === s).length;
  return NextResponse.json({ ok: true, sent: count("sent"), skipped: count("skipped"), retry: count("retry"), failed: count("failed") });
}

export const GET = run;
export const POST = run;
