import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountUser } from "@/lib/data/account";
import { getMyReturn } from "@/lib/data/returns";
import { getSettings } from "@/lib/data/settings";
import { ReturnBadge, ReturnTimeline } from "@/components/returns/return-parts";
import { dateTime, naira, shortDate, sizeLabel } from "@/lib/format";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ sent?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Return ${number.toUpperCase()}`, robots: { index: false } };
}

const REFUND_TO: Record<string, string> = { card: "your card", original_method: "the way you paid", bank_transfer: "your bank account", store_credit: "store credit" };
const CONDITION: Record<string, string> = { unopened: "Sealed", opened: "Opened", damaged: "Damaged" };

export default async function ReturnPage({ params, searchParams }: Props) {
  const { number } = await params;
  const { sent } = await searchParams;
  await getAccountUser(`/account/returns/${number}`);
  const [ret, settings] = await Promise.all([getMyReturn(number), getSettings()]);
  if (!ret) notFound();
  const h = settings.atelier?.hours;

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-meta font-normal text-soft">
        <Link href="/account/returns" className="hover:text-ink">Returns</Link> <span aria-hidden>/</span> <span className="text-ink">{ret.number}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2">{ret.number}</h1>
        <ReturnBadge status={ret.status} />
      </div>
      <p className="mt-1 text-meta font-normal text-soft">
        For order <Link href={`/account/orders/${ret.orderNumber}`} className="text-ink underline underline-offset-2">{ret.orderNumber}</Link> · requested {dateTime(ret.requestedAt)}
      </p>

      {sent && ret.status === "requested" && (
        <div role="status" className="mt-8 bg-sage-bg p-5">
          <p className="text-body font-medium text-sage">We have your request.</p>
          <p className="mt-1 text-body">We&rsquo;ll check it within a working day and email you what happens next. Keep the bottle in its box until then.</p>
        </div>
      )}

      {ret.status === "declined" ? (
        <div className="mt-8 border-l-2 border-berry bg-panel p-5">
          <p className="text-body font-medium">We can&rsquo;t take this one back</p>
          {ret.decisionNote && <p className="mt-1 text-body text-soft">{ret.decisionNote}</p>}
          <p className="mt-3 text-body">Questions? <Link href={`/contact?order=${ret.orderNumber}`} className="underline underline-offset-2">Contact us</Link>.</p>
        </div>
      ) : (
        <div className="mt-10"><ReturnTimeline ret={ret} /></div>
      )}

      {ret.status === "approved" && (
        <div className="mt-8 bg-panel p-5 text-body">
          {ret.method === "atelier" ? (
            <>
              <p className="font-medium">Bring it to the atelier{ret.dropOffBy ? ` by ${shortDate(ret.dropOffBy)}` : ""}</p>
              <p className="mt-1 text-soft">{settings.atelier?.address}</p>
              {h && <p className="mt-1 text-soft">Mon to Fri {h.mon_fri} · Sat {h.sat} · Sun {h.sun}</p>}
              <p className="mt-3">Say the return number, {ret.number}.</p>
            </>
          ) : (
            <>
              <p className="font-medium">A rider will collect it{ret.pickupAt ? ` on ${dateTime(ret.pickupAt)}` : ""}</p>
              <p className="mt-1 text-soft">{ret.pickupAt ? "Have it boxed and ready." : "We'll message you to agree a time."}</p>
            </>
          )}
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <dl className="flex flex-col gap-5 text-body">
          <div><dt className="text-meta font-normal text-soft">Reason</dt><dd className="mt-1">{ret.reason}</dd>{ret.detail && <dd className="mt-1 text-soft">{ret.detail}</dd>}</div>
          <div><dt className="text-meta font-normal text-soft">Condition</dt><dd className="mt-1">{CONDITION[ret.condition] ?? ret.condition}</dd></div>
          <div>
            <dt className="text-meta font-normal text-soft">How it comes back</dt>
            <dd className="mt-1">{ret.method === "atelier" ? "Drop off at the atelier, free" : `Rider pickup${ret.methodFee ? `, ${naira(ret.methodFee)} taken off the refund` : ", free"}`}</dd>
          </div>
          <div>
            <dt className="text-meta font-normal text-soft">Refund</dt>
            <dd className="mt-1">
              {ret.refund != null ? <span className="tabular font-semibold">{naira(ret.refund)}</span> : "To be confirmed"} to {REFUND_TO[ret.refundTo] ?? ret.refundTo}
              {ret.status !== "refunded" && <span className="text-soft">, once we&rsquo;ve checked it. Banks take up to {settings.returns.refund_working_days} working days.</span>}
            </dd>
          </div>
        </dl>
        <div>
          <p className="text-meta font-normal text-soft">Items</p>
          <ul className="mt-2 border-t border-line">
            {ret.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-4 border-b border-line py-3 text-body">
                <span>{l.name}{l.sizeMl ? <span className="text-soft"> · {sizeLabel(l.sizeMl)}</span> : null}</span>
                <span className="tabular text-soft">× {l.qty}</span>
              </li>
            ))}
          </ul>
          {ret.photos.length > 0 && (
            <div className="mt-6">
              <p className="text-meta font-normal text-soft">Your photos</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ret.photos.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs, not worth optimising
                  <img key={i} src={src} alt={`Photo ${i + 1}`} className="size-24 border border-line object-cover" />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
