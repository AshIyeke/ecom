import type { Metadata } from "next";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";

export const metadata: Metadata = {
  title: "Shop all perfumes",
  description: "Our own oud perfumes and the designer brands we stock, in one place. Filter by family, brand, price and size.",
  alternates: { canonical: "/shop" },
};

export default async function Shop({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ShelfPage
      title="Shop all"
      intro="Our own perfumes and the designer brands we stand behind, on one shelf."
      crumbs={[{ label: "Shop all" }]}
      scope={{}}
      searchParams={await searchParams}
      basePath="/shop"
    />
  );
}
