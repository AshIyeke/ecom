import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBag, getSampleChoices } from "@/lib/data/bag";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { clock, sizeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [bag, settings, supabase, sampleChoices] = await Promise.all([getBag(), getSettings(), createClient(), getSampleChoices()]);
  if (bag.lines.length === 0 || bag.hasProblems) redirect("/bag");

  // Prefill for signed-in shoppers: profile and default address.
  const { data: auth } = await supabase.auth.getUser();
  let prefill: Record<string, string | null> = { email: bag.email, phone: bag.phone };
  if (auth.user) {
    const [{ data: profile }, { data: address }] = await Promise.all([
      supabase.from("profiles").select("first_name, last_name, phone, email").eq("id", auth.user.id).maybeSingle(),
      supabase.from("addresses").select("street, area, state, landmark").eq("user_id", auth.user.id).order("is_default", { ascending: false }).limit(1).maybeSingle(),
    ]);
    prefill = {
      email: profile?.email ?? auth.user.email ?? null,
      phone: profile?.phone ?? bag.phone,
      first_name: profile?.first_name ?? null,
      last_name: profile?.last_name ?? null,
      ...(address ?? {}),
    };
  }

  const summaryLines = bag.lines.map((l) => {
    const own = l.kind === "bundle" || !l.brand || l.brand === "Oud & Origin";
    const [lead, ...rest] = l.name.split(" | ");
    const size = l.kind === "variant" ? sizeLabel(l.sizeMl, l.isSample) : l.items.length ? `${l.items.length} bottles` : "";
    return {
      id: l.id,
      image: l.image,
      bold: own ? lead : l.brand,
      light: own ? (rest.length ? ` | ${rest.join(" | ")}` : "") : ` ${l.name}`,
      detail: [size, `Qty ${l.qty}`].filter(Boolean).join(" · "),
      total: l.lineTotal,
    };
  });
  const sampleNames = bag.freeSamples.map((id) => sampleChoices.find((c) => c.productId === id)?.name).filter(Boolean) as string[];
  const samplesLine = sampleNames.length
    ? `Free samples: ${sampleNames.length > 1 ? `${sampleNames.slice(0, -1).join(", ")} and ${sampleNames.at(-1)}` : sampleNames[0]}, 2 ml each`
    : null;
  const tags = [...new Set(bag.lines.map((l) => l.tag).filter((t): t is string => !!t && t.includes("%")))];
  const savingLabel = tags.length === 1 ? tags[0].replace(" · ", ", ") : tags.length ? "Set savings" : "Set saving";

  return (
    <CheckoutForm
      methods={settings.delivery.methods}
      cutoff={clock(settings.delivery.same_day_cutoff)}
      initialQuote={bag.quote}
      prefill={prefill}
      signedIn={!!auth.user}
      holdMinutes={settings.payments?.bank_transfer_hold_minutes ?? 30}
      summaryLines={summaryLines}
      samplesLine={samplesLine}
      savingLabel={savingLabel}
    />
  );
}
