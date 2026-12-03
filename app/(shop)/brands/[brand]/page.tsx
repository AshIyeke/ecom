import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { getBrands } from "@/lib/data/catalogue";

async function findBrand(slug: string) {
  return (await getBrands()).find((b) => b.slug === slug) ?? null;
}

export async function generateStaticParams() {
  return (await getBrands()).map((b) => ({ brand: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const b = await findBrand((await params).brand);
  if (!b) return {};
  return {
    title: `${b.name} perfume in Lagos`,
    description: b.intro?.slice(0, 155) ?? `Shop ${b.name} at Oud & Origin. Sealed bottles, same-day delivery in Lagos.`,
    alternates: { canonical: `/brands/${b.slug}` },
  };
}

export default async function BrandPage({ params, searchParams }: { params: Promise<{ brand: string }>; searchParams: SearchParams }) {
  const b = await findBrand((await params).brand);
  if (!b) notFound();
  const meta = [b.country, b.founded && `founded ${b.founded}`].filter(Boolean).join(" · ");
  return (
    <ShelfPage
      eyebrow={meta || (b.is_own ? "Made by us" : "Designer brand")}
      title={b.name}
      intro={b.intro}
      crumbs={[{ href: "/brands", label: "Brands" }, { label: b.name }]}
      scope={{ brand: [b.slug] }}
      hide={["brand"]}
      searchParams={await searchParams}
      basePath={`/brands/${b.slug}`}
    />
  );
}
