import type { Metadata } from "next";
import Link from "next/link";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";

export const metadata: Metadata = {
  title: "Designer brands",
  description: "Tom Ford, Creed, Amouage, Kayali and more, sealed and sourced from the brands and their distributors. Same-day delivery in Lagos.",
  alternates: { canonical: "/designer-brands" },
};

export default async function DesignerBrands({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ShelfPage
      eyebrow="Sealed and sourced"
      title="Designer brands"
      intro={
        <>
          Bought from the brands and their distributors, never grey stock.{" "}
          <Link href="/brands" className="text-ink underline underline-offset-2">See brands A to Z</Link>.
        </>
      }
      crumbs={[{ label: "Designer brands" }]}
      scope={{ shelf: "designer", type: ["perfume"] }}
      hide={["type"]}
      searchParams={await searchParams}
      basePath="/designer-brands"
    />
  );
}
