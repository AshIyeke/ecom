import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { naira } from "@/lib/format";
import { BTN_SOLID, Questions } from "@/components/content/questions";

export const metadata: Metadata = {
  title: "Returns",
  description: "How to return a perfume to Oud & Origin: which bottles can come back, how long you have, and how refunds work.",
  alternates: { canonical: "/returns" },
};

const START = "/account/returns/new";
const GUEST = `/account/sign-in?next=${encodeURIComponent(START)}`;

function List({ title, rows, dark }: { title: string; rows: string[]; dark?: boolean }) {
  return (
    <div className={dark ? "flex flex-col bg-ink px-6 py-7 text-on-ink lg:px-10 lg:py-9" : "flex flex-col bg-panel px-6 py-7 lg:px-10 lg:py-9"}>
      <h3 className="pb-5 text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">{title}</h3>
      <ol className="flex flex-col">
        {rows.map((r, i) => (
          <li key={r} className={`flex gap-5 border-t py-4 ${dark ? "border-on-ink/20" : "border-line"}`}>
            <span className={`text-[13px] ${dark ? "text-[#e2b38a]" : "text-caramel"}`}>{String(i + 1).padStart(2, "0")}</span>
            <span className={`text-[15px] lg:text-[16px] ${dark ? "text-[#d8d2c8]" : ""}`}>{r}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Returns policy (Figma 231:852 / 232:865). Window, fees, drop-off and refund days come from settings.returns. */
export default async function ReturnsPolicy() {
  const s = await getSettings();
  const r = s.returns;
  const pickup = r.methods.find((x) => x.id === "rider_pickup");
  const where = s.atelier?.address ?? "Awolowo Road, Ikoyi";
  const nationwide = s.delivery.methods.find((x) => x.id === "nationwide");

  const steps = [
    ["Start a return", "From your account. Checked out as a guest? Sign in with the email on the order and it is there. Pick the bottles and tell us why."],
    ["Send it back", `Drop it at the atelier on ${where}, for free${pickup ? `, or book a rider pickup in Lagos for ${naira(pickup.fee_ngn)}` : ""}. You have ${r.drop_off_days} days.`],
    ["We check the seal", "We look at the seal and cap, and reply within one working day."],
    ["Get your refund", `Back to your card within ${r.refund_working_days} working days, or as store credit.`],
  ];

  return (
    <>
      <section className="flex flex-col-reverse lg:flex-row">
        <div className="flex flex-col justify-center gap-5 bg-peach px-4 py-10 lg:min-h-160 lg:w-1/2 lg:gap-6 lg:py-18 lg:pr-18 lg:pl-12">
          <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Returns</p>
          <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]" data-reveal>Changed your mind? Send it back sealed</h1>
          <p className="text-[15px] leading-[1.5] lg:text-[17px]">
            Unopened bottles can come back within {r.window_days} days of delivery. Faulty bottles can come back even if opened. Your refund goes to your card or to store credit.
          </p>
          <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-7">
            <Link href={START} className={BTN_SOLID}>Start a return</Link>
            <Link href={GUEST} className="text-[13px] font-medium tracking-[0.03em] uppercase underline underline-offset-2 max-sm:text-center">Bought as a guest? Sign in with your order email</Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
          <Image src="/images/about/designer-flacon.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <section aria-labelledby="what" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <h2 id="what" className="text-h2" data-reveal>What can come back</h2>
          <p className="text-[14px] text-soft lg:text-[15px]">Perfume cannot be resold once the seal is broken, so the seal decides most returns.</p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-6">
          <List
            dark
            title="Can come back"
            rows={[
              `Sealed, unused bottles in their box, within ${r.window_days} days`,
              `Faulty or leaking bottles, even opened (add photos within ${r.damage_report_hours} hours)`,
              "The wrong perfume or size sent by us",
              "Gift sets with every piece still sealed",
            ]}
          />
          <List
            title="Cannot come back"
            rows={[
              "Opened bottles that are not faulty",
              "Free samples that came with your order",
              ...(r.delivery_fee_refunded ? [] : ["Delivery fees, unless the bottle was faulty"]),
              "Gift wrap",
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="how" className="flex flex-col bg-panel lg:flex-row">
        <div className="relative aspect-square lg:aspect-auto lg:min-h-180 lg:w-[44.5%] lg:shrink-0">
          <Image src="/images/products/smoked-agarwood-07.jpg" alt="" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center gap-5 px-4 py-12 lg:flex-1 lg:py-20 lg:pr-12 lg:pl-20">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">How it works</p>
          <h2 id="how" className="text-h2">Four steps, about a week</h2>
          <ol className="flex flex-col gap-5">
            {steps.map(([t, x], i) => (
              <li key={t} className="flex gap-6 border-t border-line pt-4.5">
                <span className="text-[13px] text-caramel">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1.5">
                  <p className="text-[14px] font-medium tracking-[0.03em] uppercase">{t}</p>
                  <p className="text-[15px] leading-[1.5] text-soft">{x}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href={START} className={`${BTN_SOLID} mt-3 self-start max-sm:self-stretch`}>Start a return</Link>
        </div>
      </section>

      <section aria-labelledby="refunds" className="flex flex-col gap-8 px-4 py-12 lg:gap-12 lg:px-12 lg:py-24">
        <h2 id="refunds" className="text-h2" data-reveal>Choose how your money comes back</h2>
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-6">
          <div className="flex flex-col gap-4 border border-ink bg-canvas px-6 py-7 lg:px-10 lg:py-9">
            <span className="text-[13px] text-caramel">01</span>
            <h3 className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">To your card</h3>
            <p className="text-[15px] font-medium">Within {r.refund_working_days} working days of the check</p>
            <p className="text-[15px] leading-[1.5] text-soft">Goes back to the card or account you paid with. Your bank may take a little longer to show it.</p>
          </div>
          <div className="flex flex-col gap-4 bg-peach px-6 py-7 lg:px-10 lg:py-9">
            <span className="text-[13px] text-caramel">02</span>
            <h3 className="text-[24px] leading-[1.05] font-light uppercase lg:text-[28px]">Store credit</h3>
            <p className="text-[15px] font-medium">Added once the bottle is checked</p>
            <p className="text-[15px] leading-[1.5] text-soft">Sits in your account as a code for your next order.</p>
          </div>
        </div>
      </section>

      <Questions
        id="questions"
        title="Return questions"
        intro={<>Something else? <Link href="/contact">Message us</Link> and a person replies.</>}
        items={[
          ["Can I return a perfume I sprayed once?", "Only if it is faulty. Once the seal is broken we cannot sell the bottle again, so we take opened bottles back only when something is wrong with them."],
          ["My bottle arrived broken. What do I do?", <>Keep everything it came in and start a return within {r.damage_report_hours} hours of delivery, with photos of the bottle and the box. We send a replacement or refund in full, delivery included. <Link href={START}>Start a return</Link>.</>],
          ["Can I swap for a different perfume?", "Yes. Return the sealed bottle for store credit and use it on the one you want. If you are at the atelier, we can do the swap there and then."],
          ["I live outside Lagos. How do I send it back?", `Start the return and message us. We send you courier details; the cost is the same as a nationwide delivery${nationwide?.fee_ngn ? ` (${naira(nationwide.fee_ngn)})` : ""}, and we cover it if the bottle was faulty or we sent the wrong one.`],
          ["Can someone return a gift I sent them?", "Yes, if it is sealed. They can bring it to the atelier with the order number, or you can start the return from your account. The refund goes to you, or to them as store credit if you prefer."],
        ]}
      />
    </>
  );
}
