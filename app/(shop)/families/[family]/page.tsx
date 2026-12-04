import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShelfPage, type SearchParams } from "@/components/catalogue/shelf-page";
import { getFamilies } from "@/lib/data/catalogue";
import { FAMILY_PHOTOS } from "@/lib/family-photos";

async function findFamily(id: string) {
  return (await getFamilies()).find((f) => f.id === id) ?? null;
}

export async function generateStaticParams() {
  return (await getFamilies()).map((f) => ({ family: f.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ family: string }> }): Promise<Metadata> {
  const f = await findFamily((await params).family);
  if (!f) return {};
  return {
    title: `${f.name} perfumes`,
    description: f.story?.slice(0, 155) ?? `${f.name} perfumes at Oud & Origin.`,
    alternates: { canonical: `/families/${f.id}` },
  };
}

export default async function FamilyPage({ params, searchParams }: { params: Promise<{ family: string }>; searchParams: SearchParams }) {
  const f = await findFamily((await params).family);
  if (!f) notFound();
  return (
    <ShelfPage
      eyebrow="Scent family"
      photo={FAMILY_PHOTOS[f.id]}
      title={f.name}
      intro={
        <>
          {f.story}
          {f.key_notes?.length ? <span className="mt-3 block text-meta">Notes you will meet: {f.key_notes.join(", ")}</span> : null}
        </>
      }
      crumbs={[{ href: "/shop", label: "Shop all" }, { label: f.name }]}
      scope={{ family: [f.id] }}
      hide={["family"]}
      searchParams={await searchParams}
      basePath={`/families/${f.id}`}
    />
  );
}
