import type { Metadata } from "next";
import Link from "next/link";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";

export const metadata: Metadata = {
  title: "Our perfumes",
  description: "Extraits de parfum from single-origin agarwood, numbered by batch and made in Lagos.",
  alternates: { canonical: "/our-perfumes" },
};

export default async function OurPerfumes({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ShelfPage
      eyebrow="Made by us"
      title="Our perfumes"
      intro={
        <>
          Each one starts with agarwood from a single harvest, and its number is the batch.{" "}
          <Link href="/discovery" className="text-ink underline underline-offset-2">Try them all in the house discovery set</Link>.
        </>
      }
      crumbs={[{ label: "Our perfumes" }]}
      scope={{ shelf: "own" }}
      hide={["brand", "type", "for"]}
      searchParams={await searchParams}
      basePath="/our-perfumes"
    />
  );
}
