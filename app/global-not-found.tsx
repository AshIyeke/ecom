import type { Metadata } from "next";
import ShopLayout from "./(shop)/layout";
import { NotFoundView } from "@/components/content/not-found-view";

export const metadata: Metadata = { title: "Page not found · Oud & Origin", robots: { index: false } };

/** Unmatched URLs (there are two root layouts): the shop's 404 inside the shop's own layout, so header, bag and footer work. */
export default function GlobalNotFound() {
  return (
    <ShopLayout>
      <NotFoundView />
    </ShopLayout>
  );
}
