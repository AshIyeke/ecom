import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBag } from "@/lib/data/bag";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { sizeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [bag, settings, supabase] = await Promise.all([getBag(), getSettings(), createClient()]);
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

  const summaryLines = bag.lines.map((l) => ({
    id: l.id,
    name: `${l.kind === "variant" && l.brand ? `${l.brand} ` : ""}${l.name}`,
    detail: l.kind === "variant" ? sizeLabel(l.sizeMl, l.isSample) : l.items.map((i) => i.name).join(" + "),
    qty: l.qty,
    total: l.lineTotal,
  }));
  const freeCount = bag.freeSamples.length;
  if (freeCount) summaryLines.push({ id: "samples", name: `${freeCount} free ${freeCount === 1 ? "sample" : "samples"}`, detail: "2 ml, our own perfumes", qty: 1, total: 0 });

  return (
    <div className="px-edge pt-8 pb-section lg:pt-12">
      <h1 className="text-h2 mb-8">Checkout</h1>
      <CheckoutForm
        methods={settings.delivery.methods}
        cutoff={settings.delivery.same_day_cutoff}
        atelierAddress={settings.atelier?.address ?? "our atelier"}
        initialQuote={bag.quote}
        prefill={prefill}
        gift={bag.gift}
        giftWrapFee={settings.gifting?.gift_wrap_ngn ?? 0}
        messageMax={settings.gifting?.message_max_chars ?? 200}
        holdMinutes={settings.payments?.bank_transfer_hold_minutes ?? 30}
        summaryLines={summaryLines}
      />
    </div>
  );
}
