export const MAIN_NAV = [
  { href: "/our-perfumes", label: "Our perfumes" },
  { href: "/designer-brands", label: "Designer brands" },
  { href: "/body-mists", label: "Body mists" },
  { href: "/gifts", label: "Gifts" },
  { href: "/finder", label: "Scent quiz" },
] as const;

export const FOOTER_COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/our-perfumes", label: "Our perfumes" },
      { href: "/designer-brands", label: "Designer brands" },
      { href: "/body-mists", label: "Body mists" },
      { href: "/layering", label: "Layering sets" },
      { href: "/discovery", label: "Discovery sets" },
      { href: "/gifts", label: "Gifts" },
      { href: "/brands", label: "Brands A to Z" },
      { href: "/bestsellers", label: "Bestsellers" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/track", label: "Track an order" },
      { href: "/delivery", label: "Delivery" },
      { href: "/returns", label: "Returns" },
      { href: "/help", label: "FAQ" },
      { href: "/contact", label: "Contact us" },
      { href: "/account", label: "Your account" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "Our story" },
      { href: "/authenticity", label: "Authenticity" },
      { href: "/finder", label: "Scent quiz" },
    ],
  },
] as const;
