import type { Metadata } from "next";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";

export const metadata: Metadata = {
  title: "Bestsellers",
  description: "The perfumes Lagos buys most from Oud & Origin, ranked by units sold.",
  alternates: { canonical: "/bestsellers" },
};

export default async function Bestsellers({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return (
    <ShelfPage
      eyebrow="What Lagos is wearing"
      title="Bestsellers"
      intro="Ranked by bottles sold in the last 90 days."
      crumbs={[{ label: "Bestsellers" }]}
      scope={{ only: (p) => p.isBestseller }}
      defaultSort="bestselling"
      ranked={!sp.sort || sp.sort === "bestselling"}
      searchParams={sp}
      basePath="/bestsellers"
    />
  );
}
