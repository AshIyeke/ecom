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
      title="All perfumes"
      intro="Our own harvest perfumes, the designer brands we keep in stock in Lagos, and body mists to layer under them."
      crumbs={[{ label: "Shop" }]}
      scope={{}}
      searchParams={await searchParams}
      basePath="/shop"
    />
  );
}
