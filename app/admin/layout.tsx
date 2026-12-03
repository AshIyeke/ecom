import type { Metadata, Viewport } from "next";
import "../globals.css";
import { fontVars } from "@/lib/fonts";
import { getStaff } from "@/lib/admin/session";
import { ADMIN_NAV, ROLE_LABEL } from "@/lib/admin/nav";
import { AdminShell } from "@/components/admin/admin-shell";
import { signOut } from "@/lib/actions/auth";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Admin · Oud & Origin", template: "%s · Admin · Oud & Origin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1B1B19" };

/** Root layout of its own: moving between shop and admin is a full page load, so neither frame leaks into the other. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await getStaff();
  const groups = ADMIN_NAV.map((g) => ({
    group: g.group,
    items: g.items.filter((i) => i.roles.includes(staff.role)).map(({ href, label }) => ({ href, label })),
  })).filter((g) => g.items.length);

  return (
    <html lang="en-NG" className={fontVars}>
      <body className="min-h-dvh bg-canvas">
    <AdminShell
      groups={groups}
      who={
        <>
          <p className="truncate text-on-ink">{staff.email}</p>
          <p>{ROLE_LABEL[staff.role]}</p>
          <div className="mt-3 flex gap-4">
            {/* A full page load: the shop frame comes from the root layout, which client navigation would keep. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="underline underline-offset-4 hover:text-on-ink">View shop</a>
            <form action={signOut}>
              <button className="underline underline-offset-4 hover:text-on-ink">Sign out</button>
            </form>
          </div>
        </>
      }
    >
      {children}
    </AdminShell>
      </body>
    </html>
  );
}
