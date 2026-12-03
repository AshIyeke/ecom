import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogue } from "@/lib/data/catalogue";
import { getBundles } from "@/lib/data/bundles";
import { getSettings } from "@/lib/data/settings";
import { ProductGrid } from "@/components/product/product-card";
import { Price } from "@/components/ui/price";
import { Button } from "@/components/ui/button";
import { naira } from "@/lib/format";

export const metadata: Metadata = {
  title: "Gifts",
  description: "Perfume gifts from Lagos: gift wrap, a card in your words, prices hidden if you like. Same-day delivery across Lagos.",
};

export default async function GiftsPage() {
  const [products, bundles, settings] = await Promise.all([getCatalogue(), getBundles(), getSettings()]);
  const g = settings.gifting;
  const inStock = products.filter((p) => p.stock !== "sold_out" && p.type === "perfume" && p.fromPrice != null);
  const band = (min: number, max: number) => inStock.filter((p) => (p.fromPrice ?? 0) > min && (p.fromPrice ?? 0) <= max).sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0)).slice(0, 4);
  const best = inStock.filter((p) => p.isBestseller).sort((a, b) => (a.bestsellerRank ?? 99) - (b.bestsellerRank ?? 99)).slice(0, 4);
  const sets = bundles.filter((b) => (b.kind === "discovery_fixed" || b.kind === "layering") && !b.soldOut && b.price).slice(0, 3);

  return (
    <>
      <section className="bg-peach">
        <div className="px-edge py-section mx-auto max-w-7xl">
          <p className="text-eyebrow">Gifts</p>
          <h1 className="text-h2 mt-3 max-w-3xl">A bottle, wrapped, with a card in your words</h1>
          <ul className="mt-8 grid max-w-4xl gap-4 text-body sm:grid-cols-2">
            <li><b className="font-medium">Gift wrap</b> for {naira(g.gift_wrap_ngn)}.</li>
            <li><b className="font-medium">A card</b> with your message, up to {g.message_max_chars} characters.</li>
            {g.hide_prices_option && <li><b className="font-medium">Prices hidden</b> on everything in the box.</li>}
            {g.tell_recipient_option && <li><b className="font-medium">We can text them</b> when the rider is on the way, so they&rsquo;re home.</li>}
          </ul>
          <p className="mt-6 text-body text-soft">Choose all of this at checkout. Order by {settings.delivery.same_day_cutoff} for same-day delivery in Lagos.</p>
        </div>
      </section>

      {sets.length > 0 && (
        <section className="px-edge py-section mx-auto max-w-7xl">
          <h2 className="text-h2">Sets that open well</h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {sets.map((s) => (
              <li key={s.slug} className="flex flex-col border border-line p-6">
                <p className="text-eyebrow">{s.kind === "layering" ? "Layering set" : "Discovery set"}</p>
                <h3 className="mt-3 text-body-lg font-medium">{s.name}</h3>
                <p className="mt-1 flex-1 text-body text-soft">
                  {s.kind === "layering" ? s.items.filter((i) => i.role !== "alternate_mist").map((i) => i.product.displayName).join(" + ") : `${s.vials} vials to try before choosing a bottle`}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <Price value={s.price} was={s.kind === "layering" ? (s.listPrice ?? undefined) : undefined} />
                  <Link href={s.kind === "layering" ? `/layering/${s.slug}` : "/discovery"} className="text-btn-sm underline underline-offset-4">See it</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {best.length > 0 && (
        <section className="bg-panel">
          <div className="px-edge py-section mx-auto max-w-7xl">
            <h2 className="text-h2">The ones people come back for</h2>
            <div className="mt-10"><ProductGrid products={best} /></div>
          </div>
        </section>
      )}

      {([[0, 100_000], [100_000, 150_000]] as const).map(([min, max]) => {
        const list = band(min, max);
        return list.length ? (
          <section key={max} className="px-edge py-section mx-auto max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-h2">{min ? `${naira(min)} to ${naira(max)}` : `Under ${naira(max)}`}</h2>
              <Button asChild variant="secondary" size="sm"><Link href={`/under/${max / 1000}k`}>See all</Link></Button>
            </div>
            <div className="mt-10"><ProductGrid products={list} /></div>
          </section>
        ) : null;
      })}
    </>
  );
}
