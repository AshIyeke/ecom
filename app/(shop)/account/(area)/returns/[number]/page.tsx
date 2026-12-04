import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser } from "@/lib/data/account";
import { getMyReturn, type ReturnStatus } from "@/lib/data/returns";
import { getSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { REFUND_TO, returnItemsText } from "@/components/returns/return-parts";
import { ItemName } from "@/components/order/order-summary-panel";
import { ProductPhoto } from "@/components/product/product-photo";
import { clock, friendlyTime, naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ sent?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Return ${number.toUpperCase()}`, robots: { index: false } };
}

const CONDITION: Record<string, string> = { unopened: "Unopened, seal intact", opened: "Opened", damaged: "Damaged" };
const PAID: Record<string, [string, string]> = {
  card: ["Your card", "The card you paid with"],
  bank_transfer: ["Your bank account", "The account you paid from"],
  ussd: ["Your bank account", "The account you paid from"],
};
const eyebrow = "text-[11px] font-medium tracking-[0.05em] text-soft uppercase";
const linkCaps = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft";
/** "10:00-19:00" → "10 am to 7 pm"; "closed" stays. */
const hours = (s: string) => (/^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/.test(s) ? s.split("-").map((t) => clock(t.trim())).join(" to ") : s);
const when = (at: string) => friendlyTime(at).replace(/^Today, /, "");

type Update = { key: string; title: string; at?: string; note: string; done: boolean };

/** One return (Figma 609:5615 / 609:5826; just requested 217:754). */
export default async function ReturnPage({ params, searchParams }: Props) {
  const { number } = await params;
  const { sent } = await searchParams;
  await getAccountUser(`/account/returns/${number}`);
  const [ret, settings, catalogue] = await Promise.all([getMyReturn(number), getSettings(), getCatalogue()]);
  if (!ret) notFound();

  const address = settings.atelier?.address ?? "";
  const h = settings.atelier?.hours;
  const atelier = ret.method === "atelier";
  const items = ret.lines.reduce((n, l) => n + l.value, 0);
  const fee = ret.methodFee;
  const refund = ret.refund ?? Math.max(0, items - fee);
  const due = ret.dropOffBy ? new Date(ret.dropOffBy).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "Africa/Lagos" }) : null;
  const refundDays = settings.returns.refund_working_days;
  const [refundTitle, refundNote] =
    ret.refundTo === "store_credit" ? ["Store credit", "A code by email once we check it"] : (PAID[ret.paymentMethod ?? ""] ?? ["The way you paid", "Back to where the money came from"]);
  const directions = address ? `https://maps.google.com/?q=${encodeURIComponent(address)}` : null;

  const [title, sub] = ((): [string, string] => {
    switch (ret.status) {
      case "requested":
        return ["Request received", `${sent ? "Thank you. " : ""}We review it within a working day and email you the next step. Keep the bottle in its box until then.`];
      case "approved":
        return atelier
          ? ["Bring it to the atelier", `Drop it at ${address.split(",").slice(0, 2).join(",")}${due ? ` by ${due}` : ""}. Say the return number, ${ret.number}.`]
          : ["A rider will collect it", ret.pickupAt ? `On ${friendlyTime(ret.pickupAt)}. Have it boxed and ready.` : "We message you to agree a time. Have it boxed and ready."];
      case "received":
        return ["Checking your bottle", `We have it. Your refund follows within ${refundDays} working days of checking the seal.`];
      case "refunded":
        return ["Refunded", `${naira(refund)} went to ${REFUND_TO[ret.refundTo] ?? ret.refundTo}. Banks can take up to ${refundDays} working days to show it.`];
      case "declined":
        return ["We can't take this one back", ret.decisionNote ?? "This return doesn't meet our return rules."];
      case "written_off":
        return ["Closed", ret.decisionNote ?? "This return is closed."];
    }
  })();

  // Return updates, newest first; the step still to come sits last, hollow.
  const at = (s: ReturnStatus) => ret.events.findLast((e) => e.to === s)?.at;
  const updates: Update[] = [{ key: "start", title: "Started from your order", at: ret.requestedAt, note: `Order ${ret.orderNumber}, ${returnItemsText(ret)}.`, done: true }];
  const steps: [ReturnStatus, string, string][] = [
    ["approved", "Approved", atelier ? `Bring it to the atelier${due ? ` by ${due}` : ""}.` : "A rider collects it from your address."],
    ["declined", "Declined", ret.decisionNote ?? "We can't take this one back."],
    ["received", atelier ? "Received at the atelier" : "Collected", "We check the seal next."],
    ["refunded", "Checked and refunded", `${naira(refund)} to ${REFUND_TO[ret.refundTo] ?? ret.refundTo}.`],
    ["written_off", "Closed", ret.decisionNote ?? "Closed without a refund."],
  ];
  for (const [s, t, n] of steps) {
    const a = at(s);
    if (a) updates.push({ key: s, title: t, at: a, note: s === "approved" && ret.decisionNote ? ret.decisionNote : n, done: true });
  }
  updates.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  const next: Update | null =
    ret.status === "requested"
      ? { key: "next", title: "Approved", note: "We reply within a working day.", done: false }
      : ret.status === "approved"
        ? { key: "next", title: atelier ? "Received at the atelier" : "Collected", note: atelier ? "Once you bring it in." : "Once the rider has it.", done: false }
        : ret.status === "received"
          ? { key: "next", title: "Checked and refunded", note: `Within ${refundDays} working days. We email you when it is sent.`, done: false }
          : null;
  const rail = next ? [...updates, next] : updates;

  return (
    <div className="flex flex-col gap-10">
      <Link href="/account/returns" className={cn(linkCaps, "self-start max-lg:-mt-2 max-lg:text-[11px] max-lg:text-soft max-lg:no-underline")}>← All returns</Link>

      <div className="-mt-4 flex flex-col gap-4 lg:mt-0 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="flex min-w-0 flex-col gap-2.5">
          <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">
            Return {ret.number} · <span className="max-lg:hidden">order {ret.orderNumber}, </span>requested {shortDate(ret.requestedAt)}
          </p>
          <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[44px]">{title}</h1>
          <p className="max-w-[730px] text-[14px] lg:text-[15px]">{sub}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 pt-2 lg:flex-row lg:gap-3 lg:pt-0">
          {ret.status === "approved" && atelier && directions && (
            <a href={directions} target="_blank" rel="noreferrer" className="flex h-[52px] items-center justify-center bg-ink px-5 text-btn-lg text-on-ink hover:bg-[#33332f] lg:order-last lg:h-11 lg:text-[12px]">
              Get directions
            </a>
          )}
          <Link href="/returns" className="flex h-[52px] items-center justify-center border border-ink px-5 text-btn-lg hover:bg-panel lg:h-11 lg:text-[12px]">
            Return policy
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          <section aria-labelledby="back">
            <h2 id="back" className="border-ink pb-3 text-[22px] font-light uppercase lg:border-b lg:pb-4">Coming back</h2>
            <ul>
              {ret.lines.map((l, i) => {
                const p = catalogue.find((x) => x.slug === l.productSlug);
                const img = p?.image?.url;
                return (
                  <li key={i} className="flex items-center gap-3.5 border-b border-line py-4 lg:gap-5 lg:py-5">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[linear-gradient(180deg,#f5dfc4_0%,#efd2b0_75%,#e9c9a3_75%)] lg:h-27.5 lg:w-22">
                      {img && <ProductPhoto src={img} alt="" fill sizes="88px" className={img.startsWith("/") ? "object-cover" : "object-contain p-[12%] mix-blend-multiply"} />}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1 lg:gap-1.5">
                      <p className="text-[13px] font-light tracking-[0.03em] uppercase lg:text-[14px]">
                        <ItemName row={{ name: l.name.replace(/\s*\(set[^)]*\)\s*$/i, ""), product: p }} />
                      </p>
                      <p className="text-[12px] text-soft lg:text-[13px]">{[l.sizeMl ? `${l.sizeMl} ml` : null, `Qty ${l.qty}`].filter(Boolean).join(" · ")}</p>
                      <p className="text-[12px] text-caramel">{CONDITION[ret.condition] ?? ret.condition}</p>
                    </div>
                    <p className="tabular shrink-0 text-[14px] lg:text-[15px]">{naira(l.value)}</p>
                  </li>
                );
              })}
            </ul>
            <p className="pt-3 text-[13px] text-soft lg:pt-4">
              Reason: {ret.reason}
              {ret.detail ? ` · “${ret.detail}”` : ""}
            </p>
            {ret.photos.length > 0 && (
              <div className="flex flex-col gap-2 pt-5">
                <p className={eyebrow}>Your photos</p>
                <div className="flex flex-wrap gap-2">
                  {ret.photos.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs, not worth optimising
                    <img key={i} src={src} alt={`Photo ${i + 1}`} className="size-24 border border-line object-cover" />
                  ))}
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="updates">
            <h2 id="updates" className="pb-4 text-[22px] font-light uppercase lg:pb-5">Return updates</h2>
            <ol>
              {rail.map((u, i) => (
                <li key={u.key} className="flex gap-4 lg:gap-5">
                  <div aria-hidden className="flex w-3 shrink-0 flex-col items-center lg:w-3.5">
                    <span className={cn("size-2.5 shrink-0 rounded-full border border-ink lg:size-3", u.done ? "bg-ink" : "bg-canvas")} />
                    {i < rail.length - 1 && <span className="w-px flex-1 bg-ink" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 pb-5 lg:pb-7">
                    <div className="flex items-baseline justify-between gap-3 lg:justify-start">
                      <p className={cn("text-[13px] tracking-[0.03em] uppercase lg:text-[14px]", !u.done ? "text-soft" : i === 0 ? "font-medium" : "")}>{u.title}</p>
                      <p className="shrink-0 text-[12px] text-soft lg:text-[13px]">{u.at ? when(u.at) : <span className="lg:hidden">Pending</span>}</p>
                    </div>
                    <p className={cn("text-[14px] max-lg:hidden", !u.done && "text-soft")}>{u.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="-mx-4 flex flex-col gap-4 bg-panel px-4 py-6 lg:mx-0 lg:w-100 lg:shrink-0 lg:gap-6 lg:p-8" aria-label="Return details">
          <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
            <p className={eyebrow}>{atelier ? "Drop-off" : "Pickup"}</p>
            <p className="text-[14px]">{atelier ? "The atelier" : "From your address"}</p>
            <p className="text-[14px] text-soft">{atelier ? address : ret.pickupAt ? friendlyTime(ret.pickupAt) : "We message you to agree a time"}</p>
          </div>
          {atelier && h && (
            <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
              <p className={eyebrow}>Hours</p>
              <p className="text-[14px]">Mon to Fri, {hours(h.mon_fri)}</p>
              <p className="text-[14px] text-soft">Sat {hours(h.sat)}, Sun {hours(h.sun)}</p>
            </div>
          )}
          <div className="flex flex-col gap-1.5 border-b border-line pb-4 lg:pb-6">
            <p className={eyebrow}>Refund to</p>
            <p className="text-[14px]">{refundTitle}</p>
            <p className="text-[14px] text-soft">{refundNote}</p>
          </div>
          <dl className="flex flex-col gap-2.5 text-[14px] lg:gap-3">
            <div className="flex justify-between gap-4"><dt>{ret.lines.length === 1 ? "Item" : `${ret.lines.length} items`}</dt><dd className="tabular">{naira(items)}</dd></div>
            <div className="flex justify-between gap-4"><dt>Return method</dt><dd>{atelier ? "Atelier drop-off" : "Rider pickup"}</dd></div>
            <div className="flex justify-between gap-4"><dt>Return fee</dt><dd className={cn("tabular", fee === 0 && "text-caramel")}>{fee === 0 ? "Free" : `−${naira(fee)}`}</dd></div>
            <div className="flex items-end justify-between border-t border-ink pt-4">
              <dt className="text-[15px] font-medium tracking-[0.04em] uppercase">{ret.status === "refunded" ? "Refunded" : ret.status === "declined" || ret.status === "written_off" ? "No refund" : "Refund"}</dt>
              <dd className="tabular text-[22px]">{naira(ret.status === "declined" || ret.status === "written_off" ? 0 : refund)}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-2 pt-2 text-[14px] text-soft">
            <p className={cn(eyebrow, "max-lg:hidden")}>Good to know</p>
            <p>Delivery fees are not refunded. {ret.refund == null ? "The refund is confirmed once we have checked the bottle." : ""}</p>
          </div>
          <p className="flex flex-wrap items-baseline gap-2 text-[14px]">
            Something wrong?
            <Link href={`/contact?order=${ret.orderNumber}`} className={linkCaps}>Message us</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
