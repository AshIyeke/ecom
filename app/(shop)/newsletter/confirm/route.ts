import { NextResponse, type NextRequest } from "next/server";
import { confirmNewsletter } from "@/lib/actions/newsletter";

/** Link in the confirmation email (double opt-in). */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const ok = await confirmNewsletter(token);
  // The token carries on so the page can show "Your choices" for this subscription.
  return NextResponse.redirect(new URL(ok ? `/newsletter/subscribed?t=${token}` : "/newsletter/subscribed?invalid=1", req.url), 303);
}
