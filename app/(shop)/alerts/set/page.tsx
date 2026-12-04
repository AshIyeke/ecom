import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product/product-photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { getProductBySlug } from "@/lib/data/catalogue";
import { sizeLabel } from "@/lib/format";
import { AlertForm } from "./alert-form";

export const metadata: Metadata = { title: "Tell me when it's back", robots: { index: false } };

export default async function SetAlertPage({ searchParams }: { searchParams: Promise<{ variant?: string }> }) {
  const { variant } = await searchParams;
  if (!z.string().uuid().safeParse(variant).success) notFound();
  const { data: v } = await supabasePublic.from("variants").select("id, size_ml, is_sample, products ( slug )").eq("id", variant!).maybeSingle();
  const p = v?.products?.slug ? await getProductBySlug(v.products.slug) : null;
  if (!v || !p) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let email = auth.user?.email ?? "";
  let phone = "";
  if (auth.user) {
    const { data: prof } = await supabase.from("profiles").select("email, phone").eq("id", auth.user.id).maybeSingle();
    email = prof?.email ?? email;
    phone = prof?.phone ?? "";
  }
  const brand = p.shelf === "own" ? "Oud & Origin" : p.brandName;
  const variantView = p.variants.find((x) => x.id === v.id);
  const back = variantView && variantView.stock !== "sold_out";

  return (
    <div className="px-edge py-section mx-auto grid max-w-5xl gap-10 md:grid-cols-[minmax(0,320px)_1fr] md:gap-16">
      <Link href={`/p/${p.slug}`} className="flex items-center gap-4 md:block">
        <div className="relative aspect-square w-24 shrink-0 bg-panel md:w-auto">
          {p.image && <ProductPhoto src={p.image.url} alt={p.image.alt ?? `${brand} ${p.displayName}`} fill sizes="(min-width: 768px) 320px, 96px" className="object-contain p-2 md:p-8" />}
        </div>
        <div>
          <p className="text-body md:mt-3">
            <span className="font-medium">{brand}</span> <span className="font-light">{p.displayName}</span>
          </p>
          <p className="text-meta font-normal text-soft">{sizeLabel(v.size_ml, v.is_sample)}</p>
        </div>
      </Link>
      <div className="max-w-md">
        <p className="text-eyebrow">Back in stock</p>
        <h1 className="text-h2 mt-3">Tell me when it&rsquo;s back</h1>
        {back ? (
          <p className="text-body-lg mt-4 text-soft">
            Good news: it&rsquo;s on the shelf now. <Link href={`/p/${p.slug}`} className="text-ink underline underline-offset-2">Go to the bottle</Link>.
          </p>
        ) : (
          <>
            <p className="text-body-lg mt-4 text-soft">
              We&rsquo;ll send one message the moment this size is back, then forget your request. We don&rsquo;t hold bottles for alerts, so it goes to whoever checks out first.
            </p>
            <AlertForm variantId={v.id} email={email} phone={phone} />
          </>
        )}
      </div>
    </div>
  );
}
