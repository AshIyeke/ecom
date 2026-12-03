import type { Metadata } from "next";
import Link from "next/link";
import { getMyAlerts, getMyOrders, getProfile, getWishlist } from "@/lib/data/account";
import { OrderCard } from "@/components/account/order-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage() {
  const [profile, orders, wishlist, alerts] = await Promise.all([getProfile(), getMyOrders(5), getWishlist(), getMyAlerts()]);
  const latest = orders[0];
  const open = orders.filter((o) => ["awaiting_payment", "paid", "packed", "with_rider", "ready_to_collect"].includes(o.status));

  return (
    <>
      <p className="text-eyebrow">Your account</p>
      <h1 className="mt-3 text-h2">{profile.firstName ? `Hello, ${profile.firstName}` : "Hello"}</h1>
      <p className="mt-2 text-body text-soft">{profile.email}</p>

      {!profile.firstName && (
        <div className="mt-8 flex flex-col gap-4 bg-panel p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body">Add your name and phone so checkout fills itself in and riders can reach you.</p>
          <Button asChild variant="secondary" size="sm"><Link href="/account/details">Add your details</Link></Button>
        </div>
      )}

      <section className="mt-12" aria-labelledby="latest">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="latest" className="text-btn-lg">{open.length > 1 ? "Orders on the way" : "Latest order"}</h2>
          {orders.length > 0 && <Link href="/account/orders" className="text-body underline underline-offset-4">All orders</Link>}
        </div>
        <div className="mt-5 flex flex-col gap-3">
          {latest ? (
            (open.length > 1 ? open : [latest]).map((o) => <OrderCard key={o.number} order={o} />)
          ) : (
            <div className="border border-line p-8">
              <p className="text-body-lg">No orders yet.</p>
              <p className="mt-2 text-body text-soft">When you order, you can follow it here from packing to your door.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="sm"><Link href="/our-perfumes">Our perfumes</Link></Button>
                <Button asChild size="sm" variant="secondary"><Link href="/designer-brands">Designer brands</Link></Button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mt-12 grid gap-3 sm:grid-cols-3" aria-label="Shortcuts">
        <Tile href="/account/wishlist" title="Wishlist" line={wishlist.length ? `${wishlist.length} saved` : "Nothing saved yet"} />
        <Tile href="/account/alerts" title="Alerts" line={alerts.length ? `${alerts.length} waiting` : "No alerts set"} />
        <Tile href="/account/details" title="Your details" line="Name, phone, messages" />
      </section>
    </>
  );
}

function Tile({ href, title, line }: { href: string; title: string; line: string }) {
  return (
    <Link href={href} className="block bg-panel p-5 transition-colors hover:bg-[#f3eee5]">
      <span className="block text-btn-sm">{title}</span>
      <span className="mt-2 block text-body text-soft">{line}</span>
    </Link>
  );
}
