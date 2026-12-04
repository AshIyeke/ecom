import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCatalogue } from "@/lib/data/catalogue";
import { ProductCard } from "@/components/product/product-card";
import { FamilyChip } from "@/components/ui/family-chip";
import { Price } from "@/components/ui/price";
import { Button } from "@/components/ui/button";
import { sizeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Your scent quiz result", robots: { index: false } };

export default async function FinderResultsPage({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  if (!r || !/^[a-f0-9]{18}$/.test(r)) notFound();
  const { data: res } = await supabaseAdmin
    .from("finder_results")
    .select("answers, profile_words, top_product_id, alternate_ids, reasons")
    .eq("share_token", r)
    .maybeSingle();
  if (!res) notFound();
  const products = await getCatalogue();
  const top = products.find((p) => p.id === res.top_product_id);
  const alternates = res.alternate_ids.map((id) => products.find((p) => p.id === id)).filter((p) => !!p);
  if (!top) notFound();
  const brand = top.shelf === "own" ? "Oud & Origin" : top.brandName;
  const gift = (res.answers as { who?: string }).who === "A gift";
  const full = top.variants.filter((v) => !v.isSample);
  const sample = top.variants.find((v) => v.isSample && v.stock !== "sold_out");

  return (
    <>
      <div className="px-edge py-section mx-auto max-w-6xl">
        <p className="text-eyebrow">Your scent quiz result</p>
        {res.profile_words.length > 0 && (
          <p className="text-h2 mt-3">{res.profile_words.join(" · ")}</p>
        )}
        <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-16">
          <Link href={`/p/${top.slug}`} className="relative block aspect-square bg-panel">
            {top.image && <ProductPhoto src={top.image.url} alt={top.image.alt ?? `${brand} ${top.displayName}`} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-contain p-10" />}
            {top.family && <FamilyChip name={top.family.name} gem={top.family.gem} onPhoto className="absolute top-4 left-4" />}
          </Link>
          <div className="flex flex-col">
            <p className="text-meta text-soft">We&rsquo;d choose</p>
            <h1 className="text-pdp-name mt-2">
              <span className="font-medium">{brand}</span> <span className="font-light">{top.displayName}</span>
            </h1>
            <p className="mt-2 text-body text-soft">{[top.concentration, full.map((v) => sizeLabel(v.sizeMl)).join(" · ")].filter(Boolean).join(" · ")}</p>
            <div className="mt-4"><Price value={top.fromPrice} from={full.length > 1} className="text-[18px]" /></div>
            <ul className="mt-8 flex flex-col gap-3 border-t border-line pt-6">
              {res.reasons.map((reason) => (
                <li key={reason} className="flex gap-3 text-body">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 bg-caramel" />
                  {reason}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild><Link href={`/p/${top.slug}`}>See the bottle</Link></Button>
              <Button asChild variant="secondary"><Link href="/finder">Start again</Link></Button>
            </div>
            <p className="mt-6 text-body text-soft">
              {sample
                ? <>Not sure yet? Try a {sizeLabel(sample.sizeMl)} sample first, from the bottle&rsquo;s page.</>
                : <>Not sure yet? Every order comes with two free samples of our own perfumes.</>}
              {gift && " Buying it as a gift? Add wrapping and a card at checkout."}
            </p>
          </div>
        </div>
      </div>
      {alternates.length > 0 && (
        <section className="bg-panel">
          <div className="px-edge py-section mx-auto max-w-6xl">
            <h2 className="text-h2">Also worth trying</h2>
            <ul className="mt-10 grid grid-cols-2 gap-2 md:gap-6">
              {alternates.map((p) => (
                <li key={p.id}><ProductCard product={p} /></li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
