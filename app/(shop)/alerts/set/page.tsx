import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FAMILY_PHOTOS } from "@/lib/family-photos";
import flacon from "@/public/images/shelves/designer-flacon.jpg";
import { notFound } from "next/navigation";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue, getHarvests, type ProductView } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { ProductPhoto } from "@/components/product/product-photo";
import { BTN_OUTLINE, BTN_SOLID } from "@/components/content/questions";
import { NumberedCards, type NumberedCard } from "@/components/content/numbered-cards";
import { VisitPanel } from "@/components/content/visit-panel";
import { naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AddSample } from "./add-sample";
import { AlertForm } from "./alert-form";

export const metadata: Metadata = { title: "Tell me when it's back", robots: { index: false } };

const uuid = z.string().uuid();
const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const fullName = (p: ProductView) => (p.shelf === "own" ? p.displayName : `${p.brandName} ${p.displayName}`);

/** "3 Dec 2026, 2:15 pm" in Lagos time. */
function stamp(v: string) {
  const t = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }).format(new Date(v));
  return `${shortDate(v)}, ${t.replace(/\s?([ap])m$/i, " $1m")}`;
}

/**
 * Back-in-stock alert (Figma 606:11642 / 606:11803). Without an alert: the peach hero holds the form.
 * With one (`alert` id from the action, or the signed-in shopper's own pending alert): the confirmation,
 * "While you wait" cards and "How we tell you".
 */
export default async function SetAlertPage({ searchParams }: { searchParams: Promise<{ variant?: string; alert?: string }> }) {
  const { variant, alert } = await searchParams;
  if (!uuid.safeParse(variant).success) notFound();
  const [catalogue, settings, harvests] = await Promise.all([getCatalogue(), getSettings(), getHarvests()]);
  const p = catalogue.find((x) => x.variants.some((v) => v.id === variant));
  const v = p?.variants.find((x) => x.id === variant);
  if (!p || !v) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  let email = user?.email ?? "";
  let phone = "";
  if (user) {
    const { data: prof } = await supabase.from("profiles").select("email, phone").eq("id", user.id).maybeSingle();
    email = prof?.email ?? email;
    phone = prof?.phone ?? "";
  }

  // The alert being confirmed: by id from the form (an unguessable key), else the shopper's own.
  let mine: { email: string | null; created_at: string } | null = null;
  if (uuid.safeParse(alert).success) {
    const { data } = await supabaseAdmin.from("stock_alerts").select("email, created_at, variant_id, status").eq("id", alert!).maybeSingle();
    if (data && data.variant_id === v.id && data.status === "pending") mine = data;
  } else if (user) {
    const { data } = await supabase
      .from("stock_alerts")
      .select("email, created_at")
      .eq("user_id", user.id)
      .eq("variant_id", v.id)
      .eq("kind", "back_in_stock")
      .eq("status", "pending")
      .limit(1)
      .maybeSingle();
    mine = data;
  }
  const channels = mine?.email
    ? ((await supabaseAdmin.from("stock_alerts").select("kind, channel").eq("variant_id", v.id).eq("email", mine.email).eq("status", "pending")).data ?? [])
    : [];
  const on = (kind: string, channel: string) => channels.some((c) => c.kind === kind && c.channel === channel);

  const name = fullName(p);
  const size = v.sizeMl ? `${v.sizeMl} ml` : "this size";
  const back = v.stock !== "sold_out";

  // While you wait: a sample of the same perfume, something close from the same family, and the next harvest (or the brand).
  const sample = p.variants.find((x) => x.isSample && x.stock !== "sold_out" && x.id !== v.id);
  const close = catalogue
    .filter((x) => x.id !== p.id && x.family?.id && x.family.id === p.family?.id && x.stock !== "sold_out" && x.type === p.type)
    .sort((a, b) => Number(b.shelf === p.shelf) - Number(a.shelf === p.shelf) || (a.bestsellerRank ?? 999) - (b.bestsellerRank ?? 999))[0];
  const resting = p.shelf === "own" ? harvests.filter((h) => h.status === "resting").sort((a, b) => (b.harvest_year ?? 0) - (a.harvest_year ?? 0))[0] : undefined;
  const sameBrand = p.shelf === "designer" ? catalogue.filter((x) => x.brandSlug === p.brandSlug && x.id !== p.id && x.stock !== "sold_out") : [];
  const cards = [
    sample && {
      title: `Try it in ${sample.sizeMl ?? 2} ml`,
      text: `A sample vial of ${p.shelf === "own" && p.number ? p.number : name} is still in stock, ${naira(sample.price)}.`,
      action: <AddSample variantId={sample.id} name={`${name} sample`} />,
    },
    close && {
      title: "Something close",
      text: `${fullName(close)} is ${p.family?.name ?? "the same family"} too, and in stock now.`,
      href: `/p/${close.slug}`,
      cta: `See ${close.shelf === "own" ? close.name : close.brandName}`,
    },
    resting && {
      title: "The next harvest",
      text: `Batch ${resting.batch} of ${resting.region} agarwood is resting at the atelier.`,
      href: "/our-perfumes#harvest-title",
      cta: "See the harvest",
    },
    sameBrand.length > 0 && {
      title: `More from ${p.brandName}`,
      text: `${sameBrand.length} other ${sameBrand.length === 1 ? "bottle" : "bottles"} from ${p.brandName} ${sameBrand.length === 1 ? "is" : "are"} on the shelf now.`,
      href: `/brands/${p.brandSlug}`,
      cta: `See ${p.brandName}`,
    },
  ].filter(Boolean) as NumberedCard[];

  const hero = (
    <section className="flex flex-col-reverse bg-peach lg:min-h-150 lg:flex-row">
      <div className="flex flex-col justify-center gap-5 px-4 py-10 lg:w-1/2 lg:gap-6 lg:px-12 lg:py-18">
        <p className={cn(EYEBROW, "text-caramel")}>Back-in-stock alert</p>
        {back ? (
          <>
            <h1 className="max-w-150 text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">It&rsquo;s back on the shelf</h1>
            <p className="max-w-150 text-[15px] leading-[1.5] lg:text-[17px]">Good news: {name} is in stock in {size} now. Bottles aren&rsquo;t held, so it goes to whoever checks out first.</p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link href={`/p/${p.slug}`} className={BTN_SOLID}>Go to the perfume</Link>
            </div>
          </>
        ) : mine ? (
          <>
            <h1 className="max-w-150 text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">We&rsquo;ll tell you when it&rsquo;s back</h1>
            <p className="max-w-150 text-[15px] leading-[1.5] lg:text-[17px]">
              {name} is sold out in {size}. When the next sealed bottles are ready, we email {mine.email} once, then the alert switches off.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              {user ? <Link href="/account/alerts" className={BTN_SOLID}>See all your alerts</Link> : <Link href="/shop" className={BTN_SOLID}>Keep shopping</Link>}
              <Link href={`/p/${p.slug}`} className={BTN_OUTLINE}>Back to the perfume</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="max-w-150 text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">Tell me when it&rsquo;s back</h1>
            <p className="max-w-150 text-[15px] leading-[1.5] lg:text-[17px]">
              {name} is sold out in {size}. We send one message the moment the next sealed bottles are ready, then forget your request. Bottles aren&rsquo;t held for alerts.
            </p>
            <AlertForm variantId={v.id} email={email} phone={phone} />
          </>
        )}
      </div>
      <Link href={`/p/${p.slug}`} aria-label={`${name}, back to the perfume`} className="relative block aspect-[4/3] bg-blush lg:aspect-auto lg:w-1/2">
        {!p.image && <Image src={p.shelf === "own" ? FAMILY_PHOTOS["oud-smoky"] : flacon} alt="" fill priority placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />}
        {p.image && (
          <ProductPhoto
            src={p.image.url}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className={p.shelf === "own" ? "object-cover" : "object-contain p-10 lg:p-24"}
          />
        )}
      </Link>
    </section>
  );

  return (
    <>
      {hero}
      {!back && <NumberedCards id="wait-title" title="While you wait" note="Ways to wear something close right now." cards={cards} />}

      {mine && !back && (
        <section aria-labelledby="tell-title" className="flex flex-col gap-8 border-t border-line px-4 py-12 lg:flex-row lg:gap-24 lg:px-12 lg:py-24">
          <div className="flex flex-col gap-4 lg:w-105 lg:shrink-0">
            <p className={cn(EYEBROW, "text-caramel")}>Your alert</p>
            <h2 id="tell-title" className="text-h2">How we tell you</h2>
            <p className="text-[15px] leading-[1.5] text-soft">
              {user
                ? "You can switch it off any time from Alerts in your account."
                : "Sign in with the same email and it shows under Alerts in your account, where you can switch it off."}
            </p>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-5 bg-panel p-6 lg:p-12">
            <p className={cn(EYEBROW, "flex items-center gap-3")}>
              <span aria-hidden className="flex size-7 items-center justify-center bg-ink text-[14px] text-on-ink">✓</span>
              Alert on
            </p>
            <h3 className="text-[22px] leading-[1.2] font-light uppercase lg:text-[28px]">{name}, {size}</h3>
            <p className="text-[15px] leading-[1.5] text-soft">Set {stamp(mine.created_at)}. One message to {mine.email} when it is back, nothing else.</p>
            <dl className="flex flex-col">
              {([["Email", on("back_in_stock", "email")], ["WhatsApp", on("back_in_stock", "whatsapp")], ["Price drops too", on("price_drop", "email")]] as const).map(([k, val]) => (
                <div key={k} className="flex gap-6 border-b border-line py-3.5 text-[13px]">
                  <dt className="w-40 shrink-0 tracking-[0.03em] uppercase">{k}</dt>
                  <dd className={val ? "" : "text-soft"}>{val ? "On" : "Off"}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-6">
              {user && <Link href="/account/alerts" className={BTN_OUTLINE}>Manage alerts</Link>}
              <Link href="/shop" className="text-link">Keep shopping</Link>
            </div>
          </div>
        </section>
      )}

      <VisitPanel settings={settings} />
    </>
  );
}
