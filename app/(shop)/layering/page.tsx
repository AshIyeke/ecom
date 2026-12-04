import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { getBundles } from "@/lib/data/bundles";
import { getSettings } from "@/lib/data/settings";
import { Price } from "@/components/ui/price";

export const metadata: Metadata = {
  title: "Layering sets",
  description: "A body mist and one of our own perfumes, chosen to wear together. Ten per cent off the pair.",
};

export default async function LayeringPage() {
  const [sets, settings] = await Promise.all([getBundles("layering"), getSettings()]);
  const pct = Math.round((settings.layering?.discount ?? 0.1) * 100);
  return (
    <div className="px-edge py-section mx-auto max-w-7xl">
      <p className="text-eyebrow">Layering sets</p>
      <h1 className="text-h2 mt-3">Mist first, perfume on top</h1>
      <p className="text-body-lg mt-4 max-w-2xl text-soft">
        Spray the mist on skin and hair, then the perfume at your pulse points. The mist softens the oud and makes it last. Each pair is {pct}% off together.
      </p>
      <ul className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2">
        {sets.map((s) => {
          const mist = s.items.find((i) => i.role === "mist");
          const perfume = s.items.find((i) => i.role === "perfume");
          return (
            <li key={s.slug}>
              <Link href={`/layering/${s.slug}`} className="group block">
                <div className="grid grid-cols-2 gap-px bg-line">
                  {[mist, perfume].map((i, n) => (
                    <div key={n} className="relative aspect-square overflow-hidden bg-panel">
                      {i?.product.image && (
                        <ProductPhoto src={i.product.image.url} alt="" fill sizes="(min-width: 640px) 25vw, 50vw" className="object-contain p-6 transition-transform duration-500 ease-quiet group-hover:scale-[1.03]" />
                      )}
                    </div>
                  ))}
                </div>
                <h2 className="mt-4 text-body-lg font-medium">{s.name}</h2>
                <p className="mt-1 text-body text-soft">
                  {mist ? `${mist.product.brandName} ${mist.product.displayName}` : ""} + {perfume ? perfume.product.displayName : ""}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <Price value={s.price} was={s.listPrice ?? undefined} />
                  {s.soldOut && <span className="text-meta text-berry">Part sold out</span>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
