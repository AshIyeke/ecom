import Link from "next/link";
import { requirePageRole } from "@/lib/admin/session";
import { INBOX_TABS, listInbox } from "@/lib/admin/data/shop";
import { AdminHeader, Empty, Tabs } from "@/components/admin/ui";
import { MessageStatusForm } from "@/components/admin/shop-forms";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Inbox" };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requirePageRole(["owner", "manager"]);
  const asked = (await searchParams).tab;
  const tab = INBOX_TABS.some(([k]) => k === asked) ? asked! : "new";
  const { rows, counts } = await listInbox(tab);
  return (
    <>
      <AdminHeader eyebrow="Sell" title="Inbox">Messages from the contact page and brand requests. Reply by email (or WhatsApp when that is all they gave), then mark it replied.</AdminHeader>
      <Tabs active={tab} items={INBOX_TABS.map(([k, l]) => ({ key: k, label: l, href: `/admin/inbox?tab=${k}`, count: counts[k] }))} />
      {rows.length === 0 ? <Empty>{tab === "new" ? "No new messages." : "None here."}</Empty> : (
        <ul className="flex flex-col gap-4">
          {rows.map((m) => (
            <li key={m.id} className="border border-line bg-canvas p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-body font-medium">{m.name}{m.topic && <span className="font-normal text-soft"> · {m.topic}</span>}</p>
                <p className="text-meta font-normal text-soft">{dateTime(m.created_at)}</p>
              </div>
              <p className="mt-1 text-meta font-normal text-soft">
                {m.email && <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: your message to Oud & Origin${m.order_number ? ` (${m.order_number})` : ""}`)}`} className="underline underline-offset-4">{m.email}</a>}
                {m.email && m.phone && " · "}
                {m.phone && (m.email ? m.phone : <a href={`https://wa.me/${m.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">WhatsApp {m.phone}</a>)}
                {m.order_number && <> · <Link href={`/admin/orders/${m.order_number}`} className="underline underline-offset-4">{m.order_number}</Link></>}
                {m.user_id && <> · <Link href={`/admin/customers/${m.user_id}`} className="underline underline-offset-4">customer</Link></>}
              </p>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-body">{m.message}</p>
              <div className="mt-4 border-t border-line pt-4"><MessageStatusForm id={m.id} status={m.status} /></div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
