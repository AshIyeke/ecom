import type { StaffRole } from "@/lib/auth/guards";

export type AdminNavItem = { href: string; label: string; roles: StaffRole[] };

const ALL: StaffRole[] = ["owner", "manager", "fulfilment"];
const OM: StaffRole[] = ["owner", "manager"];

/** Who sees what (store plan, Admin section). Pages check the same roles. */
export const ADMIN_NAV: { group: string; items: AdminNavItem[] }[] = [
  {
    group: "Sell",
    items: [
      { href: "/admin", label: "Overview", roles: OM },
      { href: "/admin/orders", label: "Orders", roles: ALL },
      { href: "/admin/fulfilment", label: "Fulfilment", roles: ALL },
      { href: "/admin/returns", label: "Returns", roles: ALL },
      { href: "/admin/customers", label: "Customers", roles: OM },
      { href: "/admin/inbox", label: "Inbox", roles: OM },
    ],
  },
  {
    group: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", roles: OM },
      { href: "/admin/inventory", label: "Inventory", roles: ALL },
      { href: "/admin/reviews", label: "Reviews", roles: OM },
      { href: "/admin/discounts", label: "Discounts", roles: OM },
    ],
  },
  {
    group: "Shop",
    items: [
      { href: "/admin/settings", label: "Settings", roles: ["owner"] },
      { href: "/admin/staff", label: "Staff", roles: ["owner"] },
      { href: "/admin/activity", label: "Activity log", roles: ["owner"] },
    ],
  },
];

export const ROLE_LABEL: Record<StaffRole, string> = { owner: "Owner", manager: "Manager", fulfilment: "Fulfilment" };

/** Where a role lands when it opens /admin. */
export const HOME_FOR: Record<StaffRole, string> = { owner: "/admin", manager: "/admin", fulfilment: "/admin/fulfilment" };

/** Delivery method ids as stored on orders (lib/domain/checkout.ts DELIVERY_IDS). */
export const METHOD_LABEL: Record<string, string> = {
  "same-day": "Same day",
  "next-day": "Next day",
  nationwide: "Nationwide",
  worldwide: "Worldwide",
  pickup: "Pickup",
};
