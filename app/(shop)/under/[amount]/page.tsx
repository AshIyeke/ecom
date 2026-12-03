import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { naira } from "@/lib/format";

/** /under/100000 or /under/100k */
function parseAmount(raw: string): number | null {
  const m = /^(\d+)(k)?$/i.exec(raw);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] ? 1000 : 1);
  return n >= 5000 && n <= 5_000_000 ? n : null;
}

export async function generateMetadata({ params }: { params: Promise<{ amount: string }> }): Promise<Metadata> {
  const n = parseAmount((await params).amount);
  return n ? { title: `Perfume under ${naira(n)}`, description: `Perfumes and mists from Oud & Origin under ${naira(n)}.` } : {};
}

export default async function Under({ params, searchParams }: { params: Promise<{ amount: string }>; searchParams: SearchParams }) {
  const { amount } = await params;
  const n = parseAmount(amount);
  if (!n) notFound();
  return (
    <ShelfPage
      eyebrow="Gifts and treats"
      title={`Under ${naira(n)}`}
      crumbs={[{ href: "/shop", label: "Shop all" }, { label: `Under ${naira(n)}` }]}
      scope={{ maxPrice: n }}
      hide={["price"]}
      defaultSort="price-desc"
      searchParams={await searchParams}
      basePath={`/under/${amount}`}
    />
  );
}
