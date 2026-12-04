import { AccountBack, AccountMenu } from "@/components/account/account-menu";
import { getAccountUser, getMyOrders, getWishlist } from "@/lib/data/account";

/** Account frame (Figma 208:547): 240 px menu, 72 px gap, page. Phone: page only, with a way back. */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await getAccountUser();
  const [orders, wishlist] = await Promise.all([getMyOrders(), getWishlist()]);
  return (
    <div className="px-4 pt-6 pb-14 lg:px-12 lg:pt-16 lg:pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-18">
        <aside className="min-w-0">
          <AccountMenu counts={{ "/account/orders": orders.length, "/account/wishlist": wishlist.length }} />
        </aside>
        <div className="min-w-0">
          <AccountBack />
          {children}
        </div>
      </div>
    </div>
  );
}
