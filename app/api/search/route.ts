import { NextResponse, type NextRequest } from "next/server";
import { searchCatalogue } from "@/lib/data/search";
import { naira } from "@/lib/format";

/** Instant results for the search box: 6 products, brands and families. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const r = await searchCatalogue(q, 6);
  return NextResponse.json(
    {
      q: r.q,
      products: r.products.slice(0, 6).map((p) => ({
        slug: p.slug,
        brand: p.shelf === "own" ? "Oud & Origin" : p.brandName,
        name: p.displayName,
        price: p.fromPrice ? naira(p.fromPrice) : null,
        image: p.image?.url ?? null,
      })),
      brands: r.brands.slice(0, 4),
      families: r.families.slice(0, 3).map((f) => ({ id: f.id, name: f.name, gem: f.gem })),
    },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
