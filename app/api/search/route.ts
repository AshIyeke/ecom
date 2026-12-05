import { NextResponse, type NextRequest } from "next/server";
import { searchCatalogue } from "@/lib/data/search";
import { naira } from "@/lib/format";

export type InstantResults = {
  q: string;
  total: number;
  products: { slug: string; name: string; sub: string; price: string | null; image: string | null }[];
  brands: { href: string; name: string }[];
  notes: { href: string; name: string; gem: string }[];
};

/** Instant results for the search overlay (Figma 250:1057): three perfumes, brands, notes and families, and the total. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const r = await searchCatalogue(q);
  const own = r.products.some((p) => p.shelf === "own");
  const body: InstantResults = {
    q: r.q,
    total: r.products.length,
    products: r.products.slice(0, 3).map((p) => ({
      slug: p.slug,
      name: p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`,
      sub: [p.shelf === "own" ? "Our own" : "Designer", p.family?.name].filter(Boolean).join(" · "),
      price: p.fromPrice ? naira(p.fromPrice) : null,
      image: p.image?.url ?? null,
    })),
    brands: [
      ...r.brands.slice(0, 3).map((b) => ({ href: `/brands/${b.slug}`, name: b.name })),
      ...(own ? [{ href: "/our-perfumes", name: "Our own perfumes" }] : []),
    ],
    notes: [
      ...r.notes.slice(0, 3).map((n) => ({ href: `/shop?notes=${encodeURIComponent(n.name.toLowerCase())}`, name: n.name, gem: n.gem })),
      ...r.families.slice(0, 1).map((f) => ({ href: `/families/${f.id}`, name: `${f.name} family`, gem: f.gem })),
    ],
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
