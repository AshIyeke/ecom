import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBundle, getBundles } from "@/lib/data/bundles";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { FamilyChip } from "@/components/ui/family-chip";
import { Price } from "@/components/ui/price";
import { sizeLabel } from "@/lib/format";
import { LayeringChooser } from "./layering-chooser";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getBundles("layering")).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getBundle((await params).slug);
  return b ? { title: `${b.name} · layering set`, description: b.description ?? undefined } : {};
}

export default async function LayeringSetPage({ params }: Props) {
  const b = await getBundle((await params).slug);
  if (!b || b.kind !== "layering") notFound();
  const mist = b.items.find((i) => i.role === "mist")!;
  const perfume = b.items.find((i) => i.role === "perfume")!;
  const alt = b.items.find((i) => i.role === "alternate_mist");
  const brandOf = (i: typeof mist) => (i.product.shelf === "own" ? "Oud & Origin" : i.product.brandName);
  const pct = b.discountPct ?? 10;

  return (
    <div className="px-edge pb-section mx-auto max-w-7xl pt-6">
      <Breadcrumbs items={[{ href: "/layering", label: "Layering sets" }, { label: b.name }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div className="grid grid-cols-2 gap-px self-start bg-line">
          {[mist, perfume].map((i) => (
            <Link key={i.variant.id} href={`/p/${i.product.slug}`} className="relative aspect-[4/5] bg-panel">
              {i.product.image && <ProductPhoto src={i.product.image.url} alt={`${brandOf(i)} ${i.product.displayName}`} fill priority sizes="(min-width: 1024px) 30vw, 50vw" className="object-contain p-8" />}
              {i.product.family && <FamilyChip name={i.product.family.name} gem={i.product.family.gem} onPhoto className="absolute top-3 left-3" />}
            </Link>
          ))}
        </div>
        <div>
          <p className="text-eyebrow">Layering set · {pct}% off the pair</p>
          <h1 className="text-pdp-name mt-3">{b.name}</h1>
          {b.description && <p className="text-body-lg mt-4 text-soft">{b.description}</p>}
          <ol className="mt-8 flex flex-col gap-4 border-t border-line pt-6">
            {[
              { step: "1", i: mist, how: "Mist on skin and hair, after a shower." },
              { step: "2", i: perfume, how: "Perfume on wrists and neck, over the mist." },
            ].map(({ step, i, how }) => (
              <li key={step} className="flex gap-4">
                <span className="tabular flex size-7 shrink-0 items-center justify-center border border-ink text-meta">{step}</span>
                <div>
                  <p className="text-body"><span className="font-medium">{brandOf(i)}</span> {i.product.displayName} <span className="text-soft">· {sizeLabel(i.variant.sizeMl)}</span></p>
                  <p className="text-meta font-normal text-soft">{how}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6"><Price value={b.price} was={b.listPrice ?? undefined} className="text-[18px]" /></div>
          <LayeringChooser
            slug={b.slug}
            perfumeId={perfume.variant.id}
            mist={{ id: mist.variant.id, name: `${brandOf(mist)} ${mist.product.displayName}`, soldOut: mist.variant.stock === "sold_out", price: mist.variant.price }}
            alt={alt ? { id: alt.variant.id, name: `${brandOf(alt)} ${alt.product.displayName}`, soldOut: alt.variant.stock === "sold_out", price: alt.variant.price } : null}
            perfumePrice={perfume.variant.price}
            perfumeSoldOut={perfume.variant.stock === "sold_out"}
            pct={pct}
          />
        </div>
      </div>
    </div>
  );
}
