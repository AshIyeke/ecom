import type { Metadata } from "next";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";

export const metadata: Metadata = {
  title: "New in",
  description: "The latest perfumes and restocks at Oud & Origin.",
  alternates: { canonical: "/new" },
};

export default async function NewIn({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ShelfPage
      eyebrow="Just landed"
      title="New in"
      crumbs={[{ label: "New in" }]}
      scope={{ only: (p) => p.isNew }}
      defaultSort="newest"
      searchParams={await searchParams}
      basePath="/new"
      empty={<p className="text-title">Nothing new this week. Check back soon.</p>}
    />
  );
}
