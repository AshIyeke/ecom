import { Fragment } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import type { ProductView } from "@/lib/data/catalogue";
import { sizeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WishlistButton } from "./wishlist-button";
import { QuickAdd } from "./quick-add";
import { Gem } from "@/components/ui/gem";

const TYPE_LABEL: Record<string, string> = {
  perfume: "Perfume",
  body_mist: "Body mist",
  hair_mist: "Hair mist",
  sample: "Sample",
  set: "Set",
  gift_box: "Gift box",
};

/** Warm studio backdrop behind every bottle: wall, then the floor line where our own photos have it (80% of the square). */
const BACKDROP = "bg-[linear-gradient(180deg,#ebddcb_0%,#e4d5c0_80%,#d9c5ac_80%,#d3bea3_100%)]";

/**
 * v6/Product Card (Figma 371:675): square photo on the warm backdrop, family chip top-left and
 * save top-right (12 px in, 8 on phone), optional rank numeral bottom-left, name in Medium,
 * type and size line, then the buy bar with the price inside it.
 * Hover: card lifts 2 px, photo zooms 1.03, buy bar fills ink. Sold out: photo fades, Notify me.
 * Our own photos are full studio shots (cover); brand photos are cut-outs on white, so they sit
 * inside the frame and multiply onto the backdrop.
 */
export function ProductCard({
  product,
  rank,
  priority = false,
  className,
  compact = false,
  note,
}: {
  product: ProductView;
  rank?: number;
  priority?: boolean;
  className?: string;
  /** Account "Saved for later" card (Figma 371:4149): wider photo, no family chip, "Add" bar. */
  compact?: boolean;
  /** Replaces the type and size line, e.g. "In stock" or "Back-in-stock alert on". */
  note?: string;
}) {
  const full = product.variants.filter((v) => !v.isSample);
  const buy = full.find((v) => v.stock !== "sold_out") ?? full[0];
  const soldOut = product.stock === "sold_out";
  const name = product.shelf === "own" ? product.displayName : `${product.brandName} ${product.displayName}`;
  const kind = product.type === "perfume" ? (product.concentration ?? "Perfume") : (TYPE_LABEL[product.type] ?? "");
  const kindLabel = kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : "";
  const studio = product.image?.url.startsWith("/") ?? false;
  const href = `/p/${product.slug}`;

  return (
    <article className={cn("group relative flex flex-col transition-transform duration-300 ease-quiet hover:-translate-y-0.5", className)}>
      <div className={cn("relative overflow-hidden", compact ? "aspect-[173/150] lg:aspect-[240/175]" : "aspect-square", BACKDROP)}>
        {product.image ? (
          <ProductPhoto
            mark={product.number ?? "O&O"}
            src={product.image.url}
            alt={product.image.alt ?? name}
            fill
            priority={priority}
            sizes={compact ? "(min-width: 1024px) 240px, 50vw" : "(min-width: 1440px) 318px, (min-width: 1024px) 30vw, 50vw"}
            className={cn(
              "transition-[transform,opacity] duration-500 ease-quiet group-hover:scale-[1.03]",
              studio ? "object-cover" : "object-contain p-[14%] mix-blend-multiply",
              soldOut && "opacity-50",
            )}
          />
        ) : (
          <div aria-hidden data-mark={product.number ?? "O&O"} className="flex h-full items-center justify-center text-logo text-soft/40 before:content-[attr(data-mark)]" />
        )}
        {product.family && !compact && (
          <span className="absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-canvas px-1.5 py-1 text-[10px] leading-none font-medium text-ink md:top-3 md:left-3 md:px-2 md:py-[5px] md:text-[11px]">
            <Gem color={product.family.gem} />
            {product.family.name}
          </span>
        )}
        <WishlistButton productId={product.id} name={name} className="absolute top-2 right-2 md:top-3 md:right-3" />
        {rank !== undefined && (
          <span aria-label={`Number ${rank}`} className="tabular absolute bottom-2 left-2.5 text-[24px] leading-none font-light text-ink md:bottom-3.5 md:left-3.5 md:text-[32px]">
            {String(rank).padStart(2, "0")}
          </span>
        )}
        {soldOut && <span className="absolute right-2 bottom-2 bg-canvas px-2 py-1 text-meta md:right-3 md:bottom-3">Sold out</span>}
        {!soldOut && !compact && product.stock === "low_stock" && <span className="absolute right-2 bottom-2 bg-canvas px-2 py-1 text-meta md:right-3 md:bottom-3">Only a few left</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 py-2.5 md:py-3.5">
        <h3 className={cn("text-[13px] leading-snug font-medium", !compact && "md:text-[15px]")}>
          <Link href={href} className="after:absolute after:inset-0">{name}</Link>
        </h3>
        {note ? (
          <p className="text-[12px] leading-snug">{note}</p>
        ) : (
          <p className="text-[11px] leading-snug text-soft md:text-[12px]">{[kindLabel, sizeLabel(buy?.sizeMl)].filter(Boolean).join("  ·  ")}</p>
        )}
      </div>
      <QuickAdd
        variantId={soldOut ? null : (buy?.id ?? null)}
        price={buy?.price ?? product.fromPrice}
        was={buy?.onSale ? buy.listPrice : undefined}
        from={full.length > 1}
        soldOut={soldOut}
        href={href}
        name={name}
        short={compact}
      />
    </article>
  );
}

/** priority: preload the first row (only for grids at the top of a page). */
export function ProductGrid({ products, ranked = false, priority = false, tile, tileAt = 6 }: { products: ProductView[]; ranked?: boolean; priority?: boolean; tile?: React.ReactNode; tileAt?: number }) {
  const at = Math.min(tileAt, products.length);
  return (
    <ul className="grid-products">
      {products.map((p, i) => (
        <Fragment key={p.id}>
          {tile && i === at && <li className="col-span-2">{tile}</li>}
          <li>
            <ProductCard product={p} rank={ranked ? i + 1 : undefined} priority={priority && i < 4} />
          </li>
        </Fragment>
      ))}
      {tile && at === products.length && <li className="col-span-2">{tile}</li>}
    </ul>
  );
}
