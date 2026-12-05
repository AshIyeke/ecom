import type { Metadata, Viewport } from "next";
import { fontVars } from "@/lib/fonts";
import "../globals.css";

import { MotionProvider } from "@/components/motion/motion-provider";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { getShopper } from "@/lib/data/shopper";
import { Footer } from "@/components/layout/footer";
import { CookieBanner } from "@/components/layout/cookie-banner";
import { BagDrawer } from "@/components/bag/bag-drawer";
import { SearchOverlay } from "@/components/search/search-overlay";
import { ShopChrome } from "@/components/layout/shop-chrome";
import { getBagCount } from "@/lib/data/bag";
import { SavedProvider } from "@/components/product/saved-provider";
import { createClient } from "@/lib/supabase/server";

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
  const [{ data: auth }, bagCount, shopper] = await Promise.all([supabase.auth.getUser(), getBagCount().catch(() => 0), getShopper().catch(() => null)]);
  const savedIds = auth.user
    ? ((await supabase.from("wishlist_items").select("product_id").eq("user_id", auth.user.id)).data ?? []).map((r) => r.product_id)
    : [];

  return (
    <html lang="en-NG" className={fontVars}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-ink focus:px-4 focus:py-3 focus:text-on-ink">
          Skip to content
        </a>
        <MotionProvider>
          <SavedProvider ids={savedIds}>
          <ShopChrome>
            <AnnouncementBar />
            <Header bagCount={bagCount} signedIn={!!auth.user} firstName={shopper?.firstName ?? null} />
          </ShopChrome>
          <main id="main" className="flex-1">
            {children}
          </main>
          <ShopChrome>
            <Footer />
          </ShopChrome>
          <div className="contents print:hidden">
            <CookieBanner />
            <BagDrawer />
            <SearchOverlay />
          </div>
          </SavedProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
