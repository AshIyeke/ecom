export const MAIN_NAV = [
  { href: "/our-perfumes", label: "Our perfumes" },
  { href: "/designer-brands", label: "Designer brands" },
  { href: "/body-mists", label: "Body mists" },
  { href: "/gifts", label: "Gifts" },
  { href: "/finder", label: "Scent quiz" },
] as const;

/**
 * Phone menu (Figma 580:5434). The design's Collections, Gift cards, The perfumer,
 * Events and gifting and Rewards are Phase 2 pages that don't exist yet, so they are left out
 * (as in the footer); Layering sets takes Collections' place.
 */
export const MENU_SHOP = [
  { href: "/our-perfumes", label: "Our perfumes" },
  { href: "/designer-brands", label: "Designer brands" },
  { href: "/body-mists", label: "Body mists" },
  { href: "/gifts", label: "Gifts" },
  { href: "/discovery", label: "Discovery sets" },
  { href: "/brands", label: "Brands A to Z" },
  { href: "/finder", label: "Scent quiz" },
  { href: "/bestsellers", label: "Bestsellers" },
  { href: "/layering", label: "Layering sets" },
] as const;
export const MENU_HELP = [
  { href: "/track", label: "Track an order" },
  { href: "/delivery", label: "Delivery" },
  { href: "/returns", label: "Returns" },
  { href: "/contact", label: "Contact us" },
  { href: "/about#visit", label: "Visit the atelier" },
  { href: "/help", label: "FAQ" },
] as const;
export const MENU_ABOUT = [
  { href: "/about", label: "Our story" },
  { href: "/about#harvests", label: "The harvest" },
  { href: "/authenticity", label: "Authenticity" },
  { href: "/journal", label: "Journal" },
  { href: "/privacy", label: "Privacy and terms" },
] as const;

/**
 * Footer columns as in Figma (Storefront · 10 Footer). Links the design shows for
 * Phase 2 pages that don't exist yet (Collections, Gift cards, The
 * perfumer, Events and gifting, Rewards) and the social links (no WhatsApp number
 * or Instagram handle yet) are left out until there is somewhere to send people.
 */
export const FOOTER_COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/our-perfumes", label: "Our own perfumes" },
      { href: "/designer-brands", label: "Designer brands" },
      { href: "/body-mists", label: "Body mists" },
      { href: "/gifts", label: "Gifts" },
      { href: "/discovery", label: "Discovery set" },
      { href: "/brands", label: "Brands A to Z" },
      { href: "/bestsellers", label: "Bestsellers" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/delivery", label: "Delivery" },
      { href: "/authenticity", label: "Authenticity" },
      { href: "/returns", label: "Returns" },
      { href: "/track", label: "Track an order" },
      { href: "/contact", label: "Contact us" },
      { href: "/help", label: "FAQ" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about#harvests", label: "The harvest" },
      { href: "/about#visit", label: "Visit the atelier" },
      { href: "/about", label: "Our story" },
      { href: "/journal", label: "Journal" },
    ],
  },
] as const;
