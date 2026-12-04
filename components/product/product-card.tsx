import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import type { ProductView } from "@/lib/data/catalogue";
import { FamilyChip } from "@/components/ui/family-chip";
import { Price } from "@/components/ui/price";
import { sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WishlistButton } from "./wishlist-button";

const TYPE_LABEL: Record<string, string> = {
  perfume: "Perfume",
  body_mist: "Body mist",
  hair_mist: "Hair mist",
  sample: "Sample",
  set: "Set",
  gift_box: "Gift box",
};

/**
 * v6 product card: square photo, family chip top-left, name (brand Medium + rest Light),
 * size line, price. Lifts 2 px and the photo zooms 1.03 on hover. Sold out shows "Notify me".
 * The whole card is one link; buying happens on the product page or the quick-add (M4).
 */
export function ProductCard({ product, rank, priority = false, className }: { product: ProductView; rank?: number; priority?: boolean; className?: string }) {
  const full = product.variants.filter((v) => !v.isSample);
  const first = full[0];
  const sizes = full.map((v) => sizeLabel(v.sizeMl)).filter(Boolean).join(" · ");
  const soldOut = product.stock === "sold_out";
  const onSale = full.some((v) => v.onSale);
  const brand = product.shelf === "own" ? "Oud & Origin" : product.brandName;

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-square overflow-hidden bg-panel">
        {product.image ? (
          <ProductPhoto
            mark={product.number ?? "O&O"}
            src={product.image.url}
            alt={product.image.alt ?? `${brand} ${product.displayName}`}
            fill
            priority={priority}
            sizes="(min-width: 1440px) 318px, (min-width: 1024px) 30vw, 50vw"
            className={cn("object-contain p-6 transition-transform duration-500 ease-quiet group-hover:scale-[1.03]", soldOut && "opacity-60")}
          />
        ) : (
          <div aria-hidden data-mark={product.number ?? "O&O"} className="flex h-full items-center justify-center text-logo text-soft/40 before:content-[attr(data-mark)]" />
        )}
        {product.family && (
          <FamilyChip name={product.family.name} gem={product.family.gem} onPhoto className="absolute top-3 left-3" />
        )}
        <WishlistButton productId={product.id} name={`${brand} ${product.displayName}`} className="absolute top-3 right-3" />
        {rank !== undefined && (
          <span className="tabular absolute right-3 bottom-3 flex size-7 items-center justify-center bg-ink text-meta text-on-ink">{rank}</span>
        )}
        {soldOut && <span className="absolute bottom-3 left-3 bg-canvas px-2.5 py-1 text-meta">Sold out</span>}
        {!soldOut && product.stock === "low_stock" && <span className="absolute bottom-3 left-3 bg-canvas px-2.5 py-1 text-meta">Only a few left</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-3 transition-transform duration-300 ease-quiet group-hover:-translate-y-0.5">
        <h3 className="text-body leading-snug">
          <Link href={`/p/${product.slug}`} className="after:absolute after:inset-0">
            <span className="font-medium">{brand}</span> <span className="font-light">{product.displayName}</span>
          </Link>
        </h3>
        <p className="text-meta font-normal text-soft">
          {[TYPE_LABEL[product.type] ?? null, product.concentration, sizes].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-auto flex items-center justify-between pt-1">
          {soldOut ? (
            <span className="text-btn-sm underline underline-offset-4">Notify me</span>
          ) : (
            <Price value={product.fromPrice} was={onSale ? first?.listPrice : undefined} from={full.length > 1} />
          )}
        </div>
      </div>
    </article>
  );
}

/** priority: preload the first row (only for grids at the top of a page). */
export function ProductGrid({ products, ranked = false, priority = false }: { products: ProductView[]; ranked?: boolean; priority?: boolean }) {
  return (
    <ul className="grid-products">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} rank={ranked ? i + 1 : undefined} priority={priority && i < 4} />
        </li>
      ))}
    </ul>
  );
}
