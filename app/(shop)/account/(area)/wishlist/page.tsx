import type { Metadata } from "next";
import Link from "next/link";
import { getWishlist } from "@/lib/data/account";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { RemoveFromWishlist } from "@/components/account/remove-buttons";
import { naira } from "@/lib/format";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const items = await getWishlist();
  return (
    <>
      <h1 className="text-h2">Wishlist</h1>
      {items.length === 0 ? (
        <div className="mt-8 border border-line p-8">
          <p className="text-body-lg">Nothing saved yet.</p>
          <p className="mt-2 text-body text-soft">Tap the heart on any bottle to keep it here. We&rsquo;ll tell you when it&rsquo;s back or on sale.</p>
          <Button asChild size="sm" className="mt-6"><Link href="/bestsellers">See bestsellers</Link></Button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-body text-soft">We&rsquo;ll email you when a saved bottle is back in stock or its price drops.</p>
          <ul className="mt-8 grid grid-cols-2 gap-x-2 gap-y-8 sm:gap-x-6 xl:grid-cols-3">
            {items.map(({ product, savedPrice }) => {
              const now = product.fromPrice;
              const dropped = savedPrice !== null && now !== null && now < savedPrice;
              return (
                <li key={product.id} className="flex flex-col gap-2">
                  <ProductCard product={product} />
                  <div className="flex items-center justify-between gap-2">
                    {dropped ? <span className="text-meta text-berry">Down from {naira(savedPrice)}</span> : <span />}
                    <RemoveFromWishlist productId={product.id} name={product.displayName} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
