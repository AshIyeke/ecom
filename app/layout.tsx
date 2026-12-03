import type { Metadata, Viewport } from "next";
import { DM_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/motion/motion-provider";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CookieBanner } from "@/components/layout/cookie-banner";
import { getBagCount } from "@/lib/data/bag";
import { SavedProvider } from "@/components/product/saved-provider";
import { createClient } from "@/lib/supabase/server";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Oud & Origin · Perfume house, Lagos", template: "%s · Oud & Origin" },
  description:
    "Our own perfumes from single-origin oud, and designer brands we stand behind. Same-day delivery across Lagos, two free samples with every order.",
  openGraph: { siteName: "Oud & Origin", locale: "en_NG", type: "website" },
};

export const viewport: Viewport = { themeColor: "#FFFEFC" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const [{ data: auth }, bagCount] = await Promise.all([supabase.auth.getUser(), getBagCount().catch(() => 0)]);
  const savedIds = auth.user
    ? ((await supabase.from("wishlist_items").select("product_id").eq("user_id", auth.user.id)).data ?? []).map((r) => r.product_id)
    : [];

  return (
    <html lang="en-NG" className={`${dmSans.variable} ${cormorant.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-ink focus:px-4 focus:py-3 focus:text-on-ink">
          Skip to content
        </a>
        <MotionProvider>
          <SavedProvider ids={savedIds}>
          <div className="contents print:hidden">
            <AnnouncementBar />
            <Header bagCount={bagCount} signedIn={!!auth.user} />
          </div>
          <main id="main" className="flex-1">
            {children}
          </main>
          <div className="contents print:hidden">
            <Footer />
            <CookieBanner />
          </div>
          </SavedProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
