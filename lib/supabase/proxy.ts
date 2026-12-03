import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const STAFF = new Set(["owner", "manager", "fulfilment", "admin"]);

// Maintenance flag, cached per server instance for 30 s so the proxy does not hit the DB on every request.
let maintenance: { on: boolean; at: number } = { on: false, at: 0 };
async function maintenanceOn(): Promise<boolean> {
  if (Date.now() - maintenance.at < 30_000) return maintenance.on;
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/settings?key=eq.maintenance&select=value`,
      { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` } },
    );
    const rows = (await res.json()) as { value: { enabled?: boolean } }[];
    maintenance = { on: !!rows?.[0]?.value?.enabled, at: Date.now() };
  } catch {
    maintenance = { on: false, at: Date.now() };
  }
  return maintenance.on;
}

/**
 * Refreshes the Supabase session cookie and applies the coarse route rules.
 * Public by default. Pages and actions still check access themselves
 * (requireUser / requireStaff); the proxy is not the only guard.
 */
export async function updateSessionProxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const role = (user?.app_metadata?.role as string | undefined) ?? null;
  const isStaff = role !== null && STAFF.has(role);

  const redirect = (to: string, next?: string) => {
    const url = new URL(to, request.url); // `to` may carry its own query (a `next` path)
    if (next) url.search = `?next=${encodeURIComponent(next)}`;
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  // Maintenance: staff, admin, API and the maintenance page itself pass through.
  if (!isStaff && !path.startsWith("/api") && !path.startsWith("/admin") && path !== "/maintenance" && !path.startsWith("/account/sign-in")) {
    if (await maintenanceOn()) {
      const url = request.nextUrl.clone();
      url.pathname = "/maintenance";
      return NextResponse.rewrite(url, { status: 503 });
    }
  }

  if (path.startsWith("/account") && !path.startsWith("/account/sign-in")) {
    if (!user) return redirect("/account/sign-in", path + request.nextUrl.search);
  }

  if (path.startsWith("/account/sign-in") && user) {
    const next = request.nextUrl.searchParams.get("next");
    return redirect(next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/account");
  }

  if (path.startsWith("/admin")) {
    if (!user) return redirect("/account/sign-in", path);
    if (!isStaff) return redirect("/");
  }

  return response;
}
