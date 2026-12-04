import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { clock, naira } from "@/lib/format";
import { DELIVERY_AREAS, type DeliveryZone } from "@/lib/delivery-areas";
import { DeliveryCheck, type CheckOption } from "@/components/content/delivery-check";
import { Questions } from "@/components/content/questions";

export const metadata: Metadata = {
  title: "Delivery",
  description: "Same-day delivery across Lagos, next-day, nationwide and worldwide, or collect from the atelier in Ikoyi. Fees, times and cut-offs.",
  alternates: { canonical: "/delivery" },
};

const WORDS = ["no", "one", "two", "three", "four", "five", "six"];

function Card({ n, price, title, lines }: { n: number; price: string; title: string; lines: string[] }) {
  return (
    <li className="flex flex-col gap-4 bg-ink p-6 text-on-ink lg:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[13px] text-[#e2b38a]">{String(n).padStart(2, "0")}</span>
        <span className="text-[24px] font-light tabular-nums lg:text-[28px]">{price}</span>
      </div>
      <h3 className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">{title}</h3>
      {lines.map((l) => (
        <p key={l} className="border-t border-on-ink/20 pt-3 text-[15px] text-[#d8d2c8]">{l}</p>
      ))}
    </li>
  );
}

/** Delivery (Figma 228:824 / 229:837). Fees, windows, cut-off and days all come from settings. */
export default async function DeliveryPage() {
  const s = await getSettings();
  const d = s.delivery;
  const m = (id: string) => d.methods.find((x) => x.id === id);
  const sameDay = m("same-day");
  const nextDay = m("next-day");
  const pickup = m("pickup");
  const nationwide = m("nationwide");
  const worldwide = m("worldwide");
  const cutoff = clock(d.same_day_cutoff);
  const where = s.atelier?.address ?? pickup?.where ?? "Awolowo Road, Ikoyi";
  const samples = s.samples?.free_per_order ?? 2;
  const fee = (x?: { fee_ngn?: number; fee_from_ngn?: number }) =>
    x?.fee_from_ngn != null ? `From ${naira(x.fee_from_ngn)}` : x?.fee_ngn ? naira(x.fee_ngn) : "Free";
  const days = (x?: { days?: string }) => x?.days ?? "a few working days";
  const short = (x?: { days?: string }) => days(x).replace(/ working days$/, "");

  const opt = {
    sameDay: { name: "Same-day", price: fee(sameDay), when: `order by ${cutoff}, arrives ${sameDay?.window ?? "this evening"}` },
    nextDay: { name: "Next-day", price: fee(nextDay), when: `arrives ${nextDay?.window ?? "tomorrow"} the next day` },
    pickup: { name: "Atelier pickup", price: fee(pickup), when: where },
    nationwide: { name: "Nationwide", price: fee(nationwide), when: days(nationwide) },
    worldwide: { name: "Worldwide", price: fee(worldwide), when: days(worldwide) },
  } satisfies Record<string, CheckOption>;
  const options: Record<DeliveryZone, CheckOption[]> = {
    sameDay: [opt.sameDay, opt.nextDay, opt.pickup],
    nextDay: [opt.nextDay, opt.pickup],
    nationwide: [opt.nationwide, opt.pickup],
    worldwide: [opt.worldwide],
  };

  const lists: [string, readonly string[]][] = [
    ["Lagos same-day", DELIVERY_AREAS.sameDay],
    ["Lagos next-day", DELIVERY_AREAS.nextDay],
    ["Nationwide", [...DELIVERY_AREAS.nationwide, "Every other state"]],
    ["Worldwide", [...DELIVERY_AREAS.worldwide, "Most other countries"]],
  ];

  const steps = [
    ["Paid", "A receipt lands in your email straight away."],
    ["Packed", `Wrapped at the atelier, with your ${WORDS[samples] ?? samples} free samples inside.`],
    ["With your rider", "In Lagos, the rider’s first name. Elsewhere, a courier tracking link."],
    ["Delivered", "Your order shows as delivered in your account, with the time."],
  ];

  return (
    <>
      <section className="flex flex-col-reverse lg:flex-row">
        <div className="flex flex-col justify-center gap-5 bg-peach px-4 py-10 lg:min-h-160 lg:w-1/2 lg:gap-6 lg:py-18 lg:pr-18 lg:pl-12">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Delivery</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]" data-reveal>Perfume delivered across Lagos, Nigeria and the world</h1>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">
            Same-day in Lagos when you order by {cutoff}. Anywhere in Nigeria in {short(nationwide)} working days, and to most countries in {short(worldwide)}.
          </p>
          <DeliveryCheck options={options} />
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
          <Image src="/images/about/attar.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <section aria-labelledby="in-lagos" className="flex flex-col gap-8 px-4 pt-12 lg:gap-12 lg:px-12 lg:pt-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="in-lagos" className="text-h2" data-reveal>In Lagos</h2>
          <p className="text-[14px] text-soft lg:text-[15px]">Three ways. Prices are per order, not per bottle.</p>
        </div>
        <ul className="grid gap-3 lg:grid-cols-3 lg:gap-6">
          <Card n={1} price={fee(sameDay)} title="Same-day" lines={[`Order by ${cutoff}`, `Arrives ${sameDay?.window ?? "this evening"} the same day`, "Most of Lagos mainland and island"]} />
          <Card n={2} price={fee(nextDay)} title="Next-day" lines={[`Order after ${cutoff}, or outside the same-day areas`, `Arrives ${nextDay?.window ?? "during the day"} the next day`, "All Lagos areas we cover"]} />
          <Card n={3} price={fee(pickup)} title="Atelier pickup" lines={[where, "We text you when it is packed", "Smell the batches while you are there"]} />
        </ul>
      </section>

      <section aria-labelledby="beyond" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:pt-18 lg:pb-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="beyond" className="text-h2" data-reveal>Across Nigeria and abroad</h2>
          <p className="text-[14px] text-soft lg:text-[15px]">Sent by courier, tracked from the atelier to your door.</p>
        </div>
        <ul className="grid gap-3 lg:grid-cols-2 lg:gap-6">
          <Card n={4} price={fee(nationwide)} title="Nationwide" lines={["All 36 states and the FCT", `Arrives in ${days(nationwide)}`, "Tracking link by text and email"]} />
          <Card n={5} price={fee(worldwide)} title="Worldwide" lines={["UK, US, Canada, Ghana, UAE and most other countries", `Arrives in ${days(worldwide)}`, `Import duties ${worldwide?.duties ?? "paid by the recipient on delivery"}`]} />
        </ul>
        <p className="bg-peach px-6 py-4.5 text-[15px]">
          Perfume ships as a restricted liquid, so a few countries cannot receive it. Checkout shows the price and whether we can send to your address before you pay.
        </p>
      </section>

      <section aria-labelledby="where" className="flex flex-col gap-8 bg-panel px-4 py-12 lg:flex-row lg:gap-18 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-4 lg:w-100 lg:shrink-0">
          <h2 id="where" className="text-h2">Where we deliver</h2>
          <p className="text-[15px] leading-[1.5] text-soft">Pick your area, state or country at checkout and we show every option and price before you pay.</p>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-8">
          {lists.map(([head, items]) => (
            <ul key={head} aria-label={head} className="flex flex-col">
              <li className="border-b border-ink pb-3.5 text-[13px] font-medium tracking-[0.04em] uppercase" aria-hidden>{head}</li>
              {items.map((a) => <li key={a} className="border-b border-line py-3 text-[15px]">{a}</li>)}
            </ul>
          ))}
        </div>
      </section>

      <section aria-labelledby="after" className="flex flex-col lg:flex-row">
        <div className="relative aspect-square lg:aspect-auto lg:min-h-155 lg:w-1/2">
          <Image src="/images/products/amber-meridian-03.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center gap-5 px-4 py-12 lg:w-1/2 lg:py-20 lg:pr-12 lg:pl-18">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">After you order</p>
          <h2 id="after" className="text-h2">You always know where it is</h2>
          <ol className="flex flex-col gap-5">
            {steps.map(([t, x], i) => (
              <li key={t} className="flex gap-5 border-t border-line pt-4">
                <span className="text-[13px] text-caramel">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1">
                  <p className="text-[14px] font-medium tracking-[0.03em] uppercase">{t}</p>
                  <p className="text-[15px] text-soft">{x}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/track" className="self-start pt-2 text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">Track an order</Link>
        </div>
      </section>

      <Questions
        id="questions"
        title="Delivery questions"
        items={[
          ["What if I am not home when the rider comes?", "The rider calls first. If nobody answers, we bring the order back to the atelier and message you to pick a new time."],
          ["Can I send perfume as a gift?", <>Yes. Add gift wrap ({naira(s.gifting?.gift_wrap_ngn ?? 0)}) and a note in your bag, and choose to hide the prices. Deliver it straight to them with their address at checkout. <Link href="/gifts">Gift ideas</Link>.</>],
          ["Can I change my address after ordering?", <>Message us before the order is packed and we will change it. Once it is with a rider, we arrange a new time instead. <Link href="/contact">Message us</Link>.</>],
          ["Who pays import duties on worldwide orders?", `The person receiving it pays any import duties or taxes when the courier delivers. They are set by the destination country, not by us.`],
        ]}
      />
    </>
  );
}
