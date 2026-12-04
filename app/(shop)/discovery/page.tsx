import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product/product-photo";
import { getBundles } from "@/lib/data/bundles";
import { getCatalogue } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { AddBundleButton } from "@/components/product/add-bundle";
import { Price } from "@/components/ui/price";
import { naira } from "@/lib/format";
import { PickFive } from "./pick-five";

export const metadata: Metadata = {
  title: "Discovery sets",
  description: "Try before the full bottle: small vials of our own perfumes, and the price of the set comes off your first bottle.",
};

export default async function DiscoveryPage() {
  const [sets, products, settings] = await Promise.all([getBundles(), getCatalogue(), getSettings()]);
  const fixed = sets.filter((s) => s.kind === "discovery_fixed");
  const pick = sets.find((s) => s.kind === "discovery_pick");
  const days = settings.discovery_credit?.window_days ?? 60;
  const samples = products
    .flatMap((p) => p.variants.filter((v) => v.isSample && v.stock !== "sold_out").map((v) => ({ id: v.id, name: `${p.shelf === "own" ? "Oud & Origin" : p.brandName} ${p.displayName}`, family: p.family?.name ?? null, own: p.shelf === "own" })))
    .sort((a, b) => Number(b.own) - Number(a.own) || a.name.localeCompare(b.name));

  return (
    <div className="px-edge py-section mx-auto max-w-7xl">
      <p className="text-eyebrow">Discovery sets</p>
      <h1 className="text-h2 mt-3">Try before the full bottle</h1>
      <p className="text-body-lg mt-4 max-w-2xl text-soft">
        Wear each one for a day. When you know which you love, the price of the set comes off your first full bottle with a code we email you. The code lasts {days} days.
      </p>

      {fixed.map((s) => (
        <section key={s.slug} className="mt-14 grid gap-10 border-t border-line pt-10 lg:grid-cols-2 lg:gap-16">
          <div className={`grid gap-px self-start bg-line ${s.items.length <= 4 ? "grid-cols-2" : "grid-cols-3"}`}>
            {s.items.slice(0, 6).map((i) => (
              <div key={i.variant.id} className="relative aspect-square bg-panel">
                {i.product.image && <ProductPhoto src={i.product.image.url} alt="" fill sizes="(min-width: 1024px) 15vw, 33vw" className="object-contain p-4" />}
              </div>
            ))}
          </div>
          <div>
            <h2 className="text-title">{s.name}</h2>
            <p className="mt-2 text-body text-soft">{s.vials} × {s.vialMl} ml vials{s.contentsNote ? `, ${s.contentsNote}` : ""}</p>
            <ul className="mt-6 flex flex-col gap-2 border-t border-line pt-4 text-body">
              {s.items.map((i) => (
                <li key={i.variant.id} className="flex justify-between gap-4">
                  <span>{i.product.displayName}</span>
                  <span className="text-soft">{i.product.family?.name}</span>
                </li>
              ))}
            </ul>
            {s.vials && s.items.length < s.vials && (
              <p className="mt-3 text-meta font-normal text-soft">Plus {s.vials - s.items.length} more from the house, chosen by us.</p>
            )}
            <div className="mt-6"><Price value={s.price} className="text-[18px]" /></div>
            <p className="mt-1 text-meta font-normal text-soft">{naira(s.creditNgn ?? s.price ?? 0)} back as credit on a full bottle.</p>
            <AddBundleButton slug={s.slug} className="mt-6" disabled={s.soldOut} label={s.soldOut ? "Sold out" : "Add set to bag"} />
          </div>
        </section>
      ))}

      {pick && (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="text-title">{pick.name}</h2>
          <p className="mt-2 max-w-2xl text-body text-soft">
            Any {pick.vials} perfumes, ours or designer, in {pick.vialMl} ml vials. {pick.price ? <>Set price {naira(pick.price)}</> : null}
            {pick.draftPrice ? " (price to be confirmed)." : "."}
          </p>
          <PickFive slug={pick.slug} need={pick.vials ?? 5} samples={samples} />
        </section>
      )}
    </div>
  );
}
