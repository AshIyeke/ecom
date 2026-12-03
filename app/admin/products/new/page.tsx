import Link from "next/link";
import { requirePageRole } from "@/lib/admin/session";
import { getProductOptions } from "@/lib/admin/data/products";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { NewProductForm } from "@/components/admin/product-forms";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  await requirePageRole(["owner", "manager"]);
  const { brands } = await getProductOptions();
  return (
    <>
      <p className="mb-4 text-meta font-normal"><Link href="/admin/products" className="underline underline-offset-4">Products</Link></p>
      <AdminHeader eyebrow="Catalogue" title="New product">It starts as a draft. Add sizes, prices and a photo, then publish.</AdminHeader>
      <Panel className="max-w-xl"><NewProductForm brands={brands.map((b) => ({ value: b.slug, label: b.name }))} /></Panel>
    </>
  );
}
