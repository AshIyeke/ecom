import type { Metadata } from "next";
import Link from "next/link";
import { getBag, getSampleChoices } from "@/lib/data/bag";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { BagLineRow } from "@/components/bag/bag-line";
import { OrderSummary } from "@/components/bag/order-summary";
import { DiscountForm } from "@/components/bag/discount-form";
import { SamplePicker } from "@/components/bag/sample-picker";
import { GiftOptions } from "@/components/bag/gift-options";
import { ProductCard } from "@/components/product/product-card";
import { clock, naira } from "@/lib/format";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };
export const dynamic = "force-dynamic";

function Title({ count }: { count: number }) {
  return (
    <h1 className="text-[22px] font-light tracking-[0.03em] uppercase lg:text-[36px]">
      <span className="font-semibold">Your bag</span> | {count}
    </h1>
  );
}

/** Bag (Figma desktop 194:387, phone 195:400, empty 195:578). */
export default async function BagPage() {
  const [bag, samples, settings] = await Promise.all([getBag(), getSampleChoices(), getSettings()]);

  if (bag.lines.length === 0) {
    const picks = (await getCatalogue()).filter((p) => p.isBestseller && p.stock !== "sold_out").slice(0, 4);
    return (
      <div className="px-edge pt-7 pb-14 lg:pt-16 lg:pb-30">
        <div className="flex max-w-xl flex-col gap-4">
          <Title count={0} />
          <p className="text-[15px] leading-normal text-soft">Nothing in here yet. Start with a bestseller, or let the quiz pick for you.</p>
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <Link href="/our-perfumes" className="flex h-[52px] items-center justify-center bg-ink px-8 text-btn-lg text-on-ink hover:bg-[#33332f] sm:flex-1">Shop our perfumes</Link>
            <Link href="/finder" className="flex h-[52px] items-center justify-center border border-ink px-5 text-btn-lg hover:bg-panel sm:flex-1">Take the scent quiz</Link>
          </div>
        </div>
        {picks.length > 0 && (
          <section className="pt-7 lg:pt-16" aria-labelledby="bestsellers">
            <h2 id="bestsellers" className="mb-3 text-[13px] font-medium tracking-[0.04em] uppercase lg:mb-6">Bestsellers this week</h2>
            <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-6">
              {picks.map((p, i) => (
                <li key={p.id} className={i > 1 ? "hidden lg:block" : undefined}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const sameDay = settings.delivery?.methods?.some((m) => m.id === "same-day");
  const count = bag.lines.reduce((n, l) => n + l.qty, 0);
  const setTags = [...new Set(bag.lines.map((l) => l.tag).filter((t): t is string => !!t && t.includes("%")))];
  const savingLabel = setTags.length === 1 ? setTags[0].replace(" · ", ", ") : setTags.length ? "Set savings" : null;

  return (
    <div className="px-edge pt-7 pb-14 lg:pt-16 lg:pb-30">
      <div className="flex items-end justify-between gap-4">
        <Title count={count} />
        <Link href="/shop" className="pb-1 text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">
          Continue shopping
        </Link>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12">
        <div>
          {sameDay && (
            <p className="bg-peach px-4 py-3.5 text-[14px] lg:px-5">Order by {clock(settings.delivery.same_day_cutoff)} for same-day delivery in Lagos.</p>
          )}
          <div className="hidden gap-6 border-b border-ink pt-6 pb-3 text-[12px] font-medium tracking-[0.04em] text-soft uppercase lg:flex" aria-hidden>
            <span className="flex-1">Product</span>
            <span className="w-[120px]">Quantity</span>
            <span className="w-[140px] text-right">Total</span>
          </div>
          <ul className="max-lg:mt-1">
            {bag.lines.map((l) => <BagLineRow key={l.id} line={l} />)}
          </ul>
          <SamplePicker choices={samples} selected={bag.freeSamples} max={settings.samples?.free_per_order ?? 2} />
          <GiftOptions gift={bag.gift} fee={settings.gifting?.gift_wrap_ngn ?? 0} maxChars={settings.gifting?.message_max_chars ?? 200} />
        </div>

        <div className="lg:sticky lg:top-24">
          <OrderSummary
            quote={bag.quote}
            savingLabel={savingLabel}
            footer={
              <>
                {bag.hasProblems ? (
                  <>
                    <button type="button" disabled className="flex h-[52px] w-full items-center justify-center bg-ink text-btn-lg text-on-ink opacity-40">Checkout</button>
                    <p role="alert" className="text-meta text-berry">Something in your bag has changed. Fix the items marked above to continue.</p>
                  </>
                ) : (
                  <Link href="/checkout" className="flex h-[52px] w-full items-center justify-between bg-ink px-6 text-[13px] text-on-ink hover:bg-[#33332f] lg:px-8">
                    <span className="tabular font-semibold">{naira(bag.quote.total)}</span>
                    <span className="font-medium tracking-[0.08em] uppercase">Checkout</span>
                  </Link>
                )}
                <p className="text-center text-[13px] text-soft">Pay by card, bank transfer or USSD.</p>
                <div className="hidden flex-col gap-2.5 border-t border-line pt-4 text-[13px] text-soft lg:flex">
                  <p>Designer bottles arrive sealed, batch codes checked.</p>
                  <p>Questions? <Link href="/contact" className="underline underline-offset-2 hover:text-ink">Chat with us</Link>.</p>
                </div>
              </>
            }
          >
            <DiscountForm current={bag.quote.discountCode} problem={bag.quote.discountMessage} />
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
