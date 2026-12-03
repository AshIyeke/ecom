import { NextResponse, type NextRequest } from "next/server";
import { confirmNewsletter } from "@/lib/actions/newsletter";

/** Link in the confirmation email (double opt-in). */
export async function GET(req: NextRequest) {
  const ok = await confirmNewsletter(req.nextUrl.searchParams.get("token") ?? "");
  return NextResponse.redirect(new URL(ok ? "/newsletter/subscribed" : "/newsletter/subscribed?invalid=1", req.url), 303);
}
