import type { Metadata } from "next";
import Link from "next/link";
import { getAddresses, getMyAlerts, getMyOrders, getProfile, getWishlist } from "@/lib/data/account";
import { getOrderForViewer, type OrderStatus, type OrderView } from "@/lib/data/orders";
import { getSettings, type ShopSettings } from "@/lib/data/settings";
import { getCatalogue } from "@/lib/data/catalogue";
import { orderToken } from "@/lib/order-link";
import { orderProducts } from "@/components/order/order-summary-panel";
import { StepBars } from "@/components/order/order-parts";
import { ProductPhoto } from "@/components/product/product-photo";
import { ProductCard } from "@/components/product/product-card";
import { AccountChips, SignOutButton } from "@/components/account/account-menu";
import { friendlyTime, naira, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const IN_PROGRESS: OrderStatus[] = ["awaiting_payment", "paid", "packed", "with_rider", "ready_to_collect", "return_requested"];
const LIST_STATUS: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  packed: "Packed",
  with_rider: "With rider",
  ready_to_collect: "Ready to collect",
  delivered: "Delivered",
  return_requested: "Return requested",
  returned: "Returned",
  refunded: "Refunded",
  cancelled: "Cancelled",
};
const link = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 hover:text-soft";

/** "Smoked Agarwood | 07 + Kayali Vanilla | 28 (set, 10% off)" → "Smoked Agarwood | 07, Kayali Vanilla | 28". */
const itemsText = (names: string[]) => names.map((n) => n.replace(/\s*\([^)]*\)$/, "").replace(/ \+ /g, ", ")).join(", ");

function headline(order: OrderView, settings: ShopSettings): [string, string] {
  const method = settings.delivery.methods.find((m) => m.id === order.deliveryMethod);
  const far = order.deliveryMethod === "nationwide" || order.deliveryMethod === "worldwide";
  const slot = (method?.window ?? order.deliveryWindow)?.replace(/ to /, " and ");
  const area = order.address?.area;
  const delivered = order.events.findLast((e) => e.to === "delivered")?.at ?? order.deliveredAt;
  switch (order.status) {
    case "awaiting_payment": return ["Waiting for payment", "We hold it while your payment comes through."];
    case "paid": return ["Paid. We're packing it", "We let you know when it leaves."];
    case "packed": return ["Packed and ready", order.deliveryMethod === "pickup" ? "We message you when it is ready to collect." : "It goes out next."];
    case "with_rider": return far ? ["On its way", method?.days ? `Usually ${method.days}.` : "Tracking follows by email."] : ["With your rider now", `Arriving today${slot ? ` between ${slot}` : ""}${area ? `, ${area}` : ""}.`];
    case "ready_to_collect": return ["Ready to collect", `From ${settings.atelier?.address ?? "our atelier"}.`];
    case "delivered": return ["Delivered", delivered ? `${friendlyTime(delivered)}${area ? `, ${area}` : ""}.` : "We hope it wears well."];
    case "return_requested": return ["Return requested", "We review it within a working day."];
    case "returned": return ["Return received", "We check it and send your refund."];
    case "refunded": return ["Refunded", "Your refund is on its way."];
    case "cancelled": return ["Cancelled", order.cancelReason ?? "Nothing more to do."];
  }
}

/** Account overview (Figma 208:529 / 209:542). */
export default async function AccountPage() {
  const [profile, orders, wishlist, alerts, addresses, settings, catalogue] = await Promise.all([
    getProfile(),
    getMyOrders(),
    getWishlist(),
    getMyAlerts(),
    getAddresses(),
    getSettings(),
    getCatalogue(),
  ]);
  const latest = orders[0] ? await getOrderForViewer(orders[0].number) : null;
  const latestPhotos = latest ? orderProducts(latest, catalogue).filter((p) => p.image) : [];
  const alertIds = new Set(alerts.map((a) => a.product?.id));
  const onAlert = wishlist.filter((w) => alertIds.has(w.product.id)).length;
  const home = addresses.find((a) => a.isDefault) ?? addresses[0];
  const recent = orders.slice(0, 3);

  const tiles = [
    { href: "/account/orders", eyebrow: "Orders", title: orders.length ? `${orders.length} ${orders.length === 1 ? "order" : "orders"}` : "No orders yet", text: "All your orders, receipts and returns in one place.", cta: "See orders" },
    {
      href: "/account/wishlist",
      eyebrow: "Wishlist",
      title: `${wishlist.length} saved`,
      text: wishlist.length ? (onAlert ? `${onAlert === wishlist.length ? (onAlert === 1 ? "It is" : "All of them are") : `${onAlert === 1 ? "One" : onAlert} of them ${onAlert === 1 ? "is" : "are"}`} on back-in-stock alerts.` : "Tap the heart on any bottle to keep it here.") : "Tap the heart on any bottle to keep it here.",
      cta: "See wishlist",
    },
    { href: "/account/addresses", eyebrow: "Addresses", title: `${addresses.length} saved`, text: home ? `Default: ${[home.street, home.area].filter(Boolean).join(", ")}.` : "Save one and checkout fills it in.", cta: "Manage addresses" },
  ];
  const rows: { href: string; label: string; note?: string }[] = [
    { href: "/account/orders", label: "Orders", note: orders.length ? String(orders.length) : undefined },
    { href: "/account/returns", label: "Returns" },
    { href: "/account/wishlist", label: "Wishlist", note: wishlist.length ? `${wishlist.length} saved` : undefined },
    { href: "/account/addresses", label: "Addresses", note: addresses.length ? `${addresses.length} saved` : undefined },
    { href: "/account/details", label: "Your details" },
    { href: "/account/alerts", label: "Alerts", note: alerts.length ? `${alerts.length} on` : undefined },
  ];

  return (
    <div className="flex flex-col gap-10 lg:gap-14">
      <div className="flex flex-col gap-8 lg:gap-0">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2 lg:gap-2.5">
            <p className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase lg:text-caramel">
              <span className="lg:hidden">My account</span>
              <span className="max-lg:hidden">Overview</span>
            </p>
            <h1 className="text-[32px] leading-tight font-light uppercase lg:text-[44px]">{profile.firstName ? `Hello, ${profile.firstName}` : "Hello"}</h1>
            <p className="text-[14px] text-soft lg:text-[15px]">Signed in as {profile.email}</p>
          </div>
          <Link href="/account/details" className="flex h-11 items-center justify-center self-start border border-ink px-5 text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-panel max-lg:hidden">
            Edit your details
          </Link>
        </div>
        <AccountChips />
      </div>

      {latest ? (
        <section aria-labelledby="latest" className="flex gap-10 bg-peach px-5 py-6 lg:p-10">
          <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="text-[11px] font-medium tracking-[0.05em] uppercase">Latest order · {latest.number}</p>
              <p className="text-[13px] text-soft max-lg:hidden">Placed {friendlyTime(latest.placedAt).replace(/^(Today|Yesterday)/, (m) => m.toLowerCase())}</p>
            </div>
            {(() => {
              const [title, sub] = headline(latest, settings);
              const first = latestPhotos[0];
              return (
                <div className="flex items-center gap-3.5">
                  {first?.image && (
                    <div className="relative h-[90px] w-[72px] shrink-0 overflow-hidden bg-[#e4d5c0] lg:hidden">
                      <ProductPhoto src={first.image.url} alt="" fill sizes="72px" className={first.image.url.startsWith("/") ? "object-cover" : "object-contain p-2 mix-blend-multiply"} />
                    </div>
                  )}
                  <div className="flex min-w-0 flex-col gap-1.5 lg:gap-5">
                    <h2 id="latest" className="text-[20px] leading-tight font-light uppercase lg:text-[30px]">{title}</h2>
                    <p className="text-[13px] lg:text-[15px]">{sub}</p>
                  </div>
                </div>
              );
            })()}
            <StepBars order={latest} className="lg:pt-2" />
            <div className="flex items-center gap-5 lg:pt-2">
              <Link
                href={`/track?number=${latest.number}&t=${orderToken(latest.number)}`}
                className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] max-lg:w-full"
              >
                Track this order
              </Link>
              <Link href={`/account/orders/${latest.number}`} className={cn(link, "max-lg:hidden")}>View order</Link>
            </div>
          </div>
          {latestPhotos.length > 0 && (
            <div className="flex shrink-0 gap-3 max-lg:hidden">
              {latestPhotos.slice(0, 2).map((p) => (
                <Link key={p.id} href={`/p/${p.slug}`} className="relative h-44 w-35 overflow-hidden bg-[linear-gradient(180deg,#ebddcb_0%,#e4d5c0_80%,#d9c5ac_80%,#d3bea3_100%)]" aria-label={p.displayName}>
                  <ProductPhoto src={p.image!.url} alt="" fill sizes="140px" className={p.image!.url.startsWith("/") ? "object-cover" : "object-contain p-4 mix-blend-multiply"} />
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="flex flex-col gap-4 bg-peach px-5 py-6 lg:p-10">
          <h2 className="text-[20px] font-light uppercase lg:text-[30px]">No orders yet</h2>
          <p className="text-[14px] lg:text-[15px]">When you order, you can follow it here from packing to your door.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/our-perfumes" className="flex h-[52px] items-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Our perfumes</Link>
            <Link href="/designer-brands" className="flex h-[52px] items-center border border-ink px-7 text-btn-lg hover:bg-canvas">Designer brands</Link>
          </div>
        </section>
      )}

      {/* Shortcuts: tiles on desktop, rows on the phone */}
      <nav aria-label="Shortcuts" className="max-lg:hidden">
        <ul className="grid grid-cols-3 gap-5">
          {tiles.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="flex h-full flex-col gap-3 border border-line p-7 transition-colors hover:border-ink">
                <span className="text-[11px] font-medium tracking-[0.05em] text-soft uppercase">{t.eyebrow}</span>
                <span className="text-[24px] font-light uppercase">{t.title}</span>
                <span className="text-[14px] text-soft">{t.text}</span>
                <span className="mt-2 text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2">{t.cta}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Shortcuts" className="lg:hidden">
        <ul>
          {rows.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="flex h-14 items-center justify-between border-b border-line">
                <span className="text-[14px] tracking-[0.03em] uppercase">{r.label}</span>
                <span className="flex items-center gap-3">
                  {r.note && <span className="text-[13px] text-soft">{r.note}</span>}
                  <span aria-hidden className="text-[16px] font-light">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {recent.length > 0 && (
        <section aria-labelledby="recent">
          <div className="flex items-center justify-between pb-1 lg:pb-5">
            <h2 id="recent" className="text-[22px] font-light uppercase lg:text-[24px]">Recent orders</h2>
            <Link href="/account/orders" className={link}>
              <span className="lg:hidden">See all</span>
              <span className="max-lg:hidden">See all orders</span>
            </Link>
          </div>
          <table className="w-full text-left text-[14px] max-lg:hidden">
            <thead>
              <tr className="border-b border-ink text-[11px] font-medium tracking-[0.05em] text-soft uppercase">
                <th scope="col" className="w-40 py-3 pr-4 font-medium">Order</th>
                <th scope="col" className="w-40 py-3 pr-4 font-medium">Date</th>
                <th scope="col" className="py-3 pr-4 font-medium">Items</th>
                <th scope="col" className="w-40 py-3 pr-4 font-medium">Total</th>
                <th scope="col" className="w-37.5 py-3 pr-4 font-medium">Status</th>
                <th scope="col" className="w-22.5 py-3"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.number} className="border-b border-line">
                  <td className="py-5 pr-4 font-medium">{o.number}</td>
                  <td className="py-5 pr-4">{shortDate(o.placedAt)}</td>
                  <td className="py-5 pr-4">{itemsText(o.itemNames)}</td>
                  <td className="tabular py-5 pr-4">{naira(o.total)}</td>
                  <td className={cn("py-5 pr-4", IN_PROGRESS.includes(o.status) && "text-caramel")}>{LIST_STATUS[o.status]}</td>
                  <td className="py-5 text-right">
                    <Link href={`/account/orders/${o.number}`} className={link} aria-label={`View ${o.number}`}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="lg:hidden">
            {(orders.length > 1 ? orders.slice(1, 3) : orders.slice(0, 1)).map((o) => (
              <li key={o.number} className="relative flex flex-col gap-1.5 border-b border-line py-4">
                <div className="flex justify-between text-[14px]">
                  <span className="font-medium">{o.number}</span>
                  <span className="tabular">{naira(o.total)}</span>
                </div>
                <p className="text-[13px]">{itemsText(o.itemNames)}</p>
                <div className="flex justify-between">
                  <p className="text-[12px] text-soft">{shortDate(o.placedAt)} · {LIST_STATUS[o.status]}</p>
                  <Link href={`/account/orders/${o.number}`} className="text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 after:absolute after:inset-0" aria-label={`View ${o.number}`}>
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {wishlist.length > 0 && (
        <section aria-labelledby="saved" className="flex flex-col gap-4 lg:gap-5">
          <div className="flex items-center justify-between">
            <h2 id="saved" className="text-[22px] font-light uppercase lg:text-[24px]">Saved for later</h2>
            <Link href="/account/wishlist" className={link}>
              <span className="lg:hidden">See all</span>
              <span className="max-lg:hidden">See wishlist</span>
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {wishlist.slice(0, 4).map((w, i) => (
              <li key={w.product.id} className={cn(i >= 2 && "max-lg:hidden")}>
                <ProductCard
                  product={w.product}
                  compact
                  note={alertIds.has(w.product.id) ? "Back-in-stock alert on" : w.product.stock === "sold_out" ? "Sold out" : w.product.stock === "low_stock" ? "Only a few left" : "In stock"}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <SignOutButton className="lg:hidden" />
    </div>
  );
}
