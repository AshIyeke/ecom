import type { Metadata } from "next";
import Link from "next/link";
import { getBag, getSampleChoices } from "@/lib/data/bag";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { BagLineRow } from "@/components/bag/bag-line";
import { OrderSummary } from "@/components/bag/order-summary";
import { DiscountForm } from "@/components/bag/discount-form";
import { SamplePicker } from "@/components/bag/sample-picker";
import { ProductGrid } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { naira } from "@/lib/format";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BagPage() {
  const [bag, samples, settings] = await Promise.all([getBag(), getSampleChoices(), getSettings()]);

  if (bag.lines.length === 0) {
    const picks = (await getCatalogue()).filter((p) => p.isBestseller && p.stock !== "sold_out").slice(0, 4);
    return (
      <div className="px-edge py-section">
        <h1 className="text-h2">Your bag is empty</h1>
        <p className="text-body-lg mt-4 max-w-xl text-soft">Start with a bestseller, or take the scent quiz and we&rsquo;ll suggest three.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link href="/shop">Shop all</Link></Button>
          <Button asChild variant="secondary"><Link href="/finder">Take the scent quiz</Link></Button>
        </div>
        {picks.length > 0 && (
          <div className="mt-16">
            <h2 className="text-eyebrow mb-6">Bestsellers</h2>
            <ProductGrid products={picks} />
          </div>
        )}
      </div>
    );
  }

  const sameDay = settings.delivery?.methods?.find((m) => m.id === "same-day");

  return (
    <div className="px-edge pt-8 pb-section lg:pt-12">
      <h1 className="text-h2">Your bag</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
        <div>
          <ul className="border-t border-line">
            {bag.lines.map((l) => <BagLineRow key={l.id} line={l} />)}
          </ul>
          <SamplePicker choices={samples} selected={bag.freeSamples} max={settings.samples?.free_per_order ?? 2} />
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary quote={bag.quote}>
            <DiscountForm current={bag.quote.discountCode} />
            <div className="mt-6">
              {bag.hasProblems ? (
                <>
                  <Button block disabled>Checkout</Button>
                  <p role="alert" className="mt-3 text-meta text-berry">Something in your bag has changed. Fix the items marked above to continue.</p>
                </>
              ) : (
                <Button asChild block><Link href="/checkout">Checkout</Link></Button>
              )}
            </div>
            <ul className="mt-5 flex flex-col gap-1.5 text-meta font-normal text-soft">
              {sameDay && <li>Same-day delivery in Lagos, {naira(sameDay.fee_ngn)}, order by {settings.delivery.same_day_cutoff}</li>}
              <li>Pay by card, bank transfer or USSD</li>
              <li>No account needed</li>
            </ul>
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
