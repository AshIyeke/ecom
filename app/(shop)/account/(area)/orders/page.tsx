import type { Metadata } from "next";
import Link from "next/link";
import { getMyOrders } from "@/lib/data/account";
import { OrderCard } from "@/components/account/order-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

export default async function OrdersPage() {
  const orders = await getMyOrders();
  return (
    <>
      <h1 className="text-h2">Orders</h1>
      {orders.length === 0 ? (
        <div className="mt-8 border border-line p-8">
          <p className="text-body-lg">No orders yet.</p>
          <p className="mt-2 text-body text-soft">Ordered as a guest with another email? Track it with the number from your confirmation.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="sm"><Link href="/shop">Start shopping</Link></Button>
            <Button asChild size="sm" variant="secondary"><Link href="/track">Track an order</Link></Button>
          </div>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {orders.map((o) => <OrderCard key={o.number} order={o} />)}
        </div>
      )}
    </>
  );
}
