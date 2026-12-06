import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/admin/session";
import { getProductForEdit, getProductOptions } from "@/lib/admin/data/products";
import { getSettings } from "@/lib/data/settings";
import { SEASONS } from "@/lib/domain/reviews";
import { AdminHeader, Panel, Pill } from "@/components/admin/ui";
import { AddVariantForm, DetailsForm, ImagesForm, StatusForm, VariantForm } from "@/components/admin/product-forms";
import { dateTime, naira } from "@/lib/format";

export async function generateMetadata() {
  return { title: "Edit product" };
}

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [p, opts, settings] = await Promise.all([getProductForEdit(id), getProductOptions(), getSettings()]);
  if (!p) notFound();
  const occasions = settings.finder.questions.find((q) => q.id === "when")?.options ?? [];
  const brand = opts.brands.find((b) => b.slug === p.brand_slug)?.name ?? p.brand_slug;

  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/products" className="underline underline-offset-4">Products</Link></p>
      <AdminHeader
        eyebrow={`${brand} · ${p.shelf === "own" ? "Our perfume" : "Designer"}`}
        title={p.display_name ?? p.name}
        actions={<>
          <Pill tone={p.status === "published" ? "good" : p.status === "draft" ? "warn" : "neutral"}>{p.status === "published" ? "Published" : p.status === "draft" ? "Draft" : "Archived"}</Pill>
          {p.status === "published" && <a href={`/p/${p.slug}`} target="_blank" rel="noreferrer" className="self-center text-meta underline underline-offset-4">See it on the shop</a>}
        </>}
      >
        /p/{p.slug}
      </AdminHeader>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Sizes and prices">
            {p.variants.map((v) => {
              const st = p.stock.get(v.id);
              return <VariantForm key={v.id} v={v} stock={st ? { on_hand: st.on_hand ?? 0, available: st.available ?? 0 } : null} />;
            })}
            <AddVariantForm productId={p.id} />
          </Panel>
          <Panel title="Details">
            <DetailsForm
              p={{ ...p, notes: (p.notes ?? {}) as { top?: string[]; heart?: string[]; base?: string[] } }}
              families={opts.families}
              occasions={occasions}
              seasons={[...SEASONS]}
            />
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Status"><StatusForm id={p.id} status={p.status} /></Panel>
          <Panel title="Photos"><ImagesForm productId={p.id} images={p.images} /></Panel>
          <Panel title="Price log">
            {p.priceLog.length ? (
              <ul className="flex flex-col gap-3">
                {p.priceLog.map((c, i) => {
                  const v = p.variants.find((x) => x.id === c.variant_id);
                  return (
                    <li key={i} className="text-body">
                      <span className="text-meta font-normal text-soft">{dateTime(c.created_at)} · {v?.size_ml ? `${v.size_ml} ml` : v?.sku}</span>
                      <span className="block tabular-nums">
                        {c.old_price_ngn !== c.new_price_ngn && <>{naira(c.old_price_ngn)} → {naira(c.new_price_ngn)}</>}
                        {c.old_sale_price_ngn !== c.new_sale_price_ngn && <> sale {c.old_sale_price_ngn ? naira(c.old_sale_price_ngn) : "none"} → {c.new_sale_price_ngn ? naira(c.new_sale_price_ngn) : "none"}</>}
                      </span>
                      {c.reason && <span className="block text-meta font-normal text-soft">{c.reason}</span>}
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-body text-soft">No price changes yet.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
