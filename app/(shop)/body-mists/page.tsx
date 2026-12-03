import type { Metadata } from "next";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";

export const metadata: Metadata = {
  title: "Body and hair mists",
  description: "Light body and hair mists to wear alone or layer under a perfume.",
  alternates: { canonical: "/body-mists" },
};

export default async function BodyMists({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ShelfPage
      eyebrow="Light and layerable"
      title="Body mists"
      intro="Wear them on their own in the heat, or under a perfume. Pair one with a perfume in a layering set and save on both."
      crumbs={[{ label: "Body mists" }]}
      scope={{ type: ["body_mist", "hair_mist"] }}
      hide={["size"]}
      searchParams={await searchParams}
      basePath="/body-mists"
    />
  );
}
