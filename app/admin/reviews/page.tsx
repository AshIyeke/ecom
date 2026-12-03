import { requirePageRole } from "@/lib/admin/session";
import { listReviews, REVIEW_TABS } from "@/lib/admin/data/extras";
import { AdminHeader, Empty, Pill, Tabs } from "@/components/admin/ui";
import { ReviewModeration } from "@/components/admin/extras-forms";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Reviews" };

export default async function Reviews({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const asked = (await searchParams).tab;
  const tab = REVIEW_TABS.some(([k]) => k === asked) ? asked! : "pending";
  const { rows, counts } = await listReviews(tab);
  return (
    <>
      <AdminHeader eyebrow="Catalogue" title="Reviews">New reviews wait here until someone publishes them. A review is marked verified when a delivered order held the product.</AdminHeader>
      <Tabs active={tab} items={REVIEW_TABS.map(([k, l]) => ({ key: k, label: l, href: `/admin/reviews?tab=${k}`, count: counts[k] }))} />
      {rows.length === 0 ? <Empty>{tab === "pending" ? "Nothing waiting. New reviews will show here." : "None here."}</Empty> : (
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <li key={r.id} className="border border-line bg-canvas p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-body font-medium">
                  {r.slug ? <a href={`/p/${r.slug}`} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">{r.product}</a> : r.product}
                </p>
                <p className="text-meta font-normal text-soft">{dateTime(r.created_at)}</p>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-body">
                <span aria-label={`${r.stars} out of 5 stars`} className="tracking-[2px]">{"★".repeat(r.stars)}<span className="text-line">{"★".repeat(5 - r.stars)}</span></span>
                <span className="text-soft">{r.author_name ?? "Anonymous"}</span>
                {r.verified && <Pill tone="good">Verified buyer</Pill>}
                {r.featured && <Pill tone="ink">Featured</Pill>}
              </p>
              {r.title && <p className="mt-3 text-body font-medium">{r.title}</p>}
              {r.body && <p className="mt-1 max-w-3xl whitespace-pre-line text-body">{r.body}</p>}
              {(r.longevity || r.projection || r.season) && (
                <p className="mt-2 text-meta font-normal text-soft">{[r.longevity && `Lasts: ${r.longevity}`, r.projection && `Projection: ${r.projection}`, r.season && `Season: ${r.season}`].filter(Boolean).join(" · ")}</p>
              )}
              <ReviewModeration id={r.id} status={r.status} featured={r.featured} reply={r.staff_reply} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
