import { render } from "@react-email/components";
import { NextResponse } from "next/server";
import { isCronRequest } from "@/lib/cron/auth";
import { renderTemplate, TEMPLATES } from "@/lib/notify/templates";

/**
 * Email preview for development: /api/dev/email?template=order_confirmed&number=OO-10482
 * Needs the CRON_SECRET bearer header; off on production deployments.
 * Extra query params become the payload (eg &code=DISC-ABC-30000).
 */
export async function GET(req: Request) {
  if (process.env.VERCEL_ENV === "production" || !isCronRequest(req)) return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  const template = url.searchParams.get("template");
  if (!template || !TEMPLATES[template]) {
    return NextResponse.json({ templates: Object.keys(TEMPLATES) });
  }
  const payload: Record<string, unknown> = Object.fromEntries(url.searchParams);
  const r = await renderTemplate({ id: "preview", template, channel: "email", to_address: "preview@example.com", user_id: null, order_id: null, payload });
  if ("skip" in r) return NextResponse.json({ skipped: r.skip });
  const html = await render(r.element);
  return new NextResponse(html.replace("<head>", `<head><title>${r.subject.replace(/</g, "&lt;")}</title>`), { headers: { "content-type": "text/html; charset=utf-8" } });
}
