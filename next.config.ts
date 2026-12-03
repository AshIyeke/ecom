import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Return photos are shrunk in the browser first; Vercel caps bodies at 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" }, globalNotFound: true },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Our own uploads.
      {
        protocol: "https",
        hostname: "ueadpcijcoweapbxzevn.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      // Development only: brand packshots from the brands' own CDNs and stand-in photos.
      // Do not ship these without permission (catalogue/README.md).
      { protocol: "https", hostname: "cdn.shopify.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },

  // The store plan's page table has the agreed URLs. The Figma prototype and the
  // old shop used others; send those to the agreed pages.
  async redirects() {
    return [
      // Figma prototype routes
      { source: "/shop/own", destination: "/our-perfumes", permanent: true },
      { source: "/shop/designer", destination: "/designer-brands", permanent: true },
      { source: "/shop/body-mists", destination: "/body-mists", permanent: true },
      { source: "/perfume/:slug", destination: "/p/:slug", permanent: true },
      { source: "/family/:slug", destination: "/families/:slug", permanent: true },
      { source: "/sign-in", destination: "/account/sign-in", permanent: true },
      { source: "/sign-in/code", destination: "/account/sign-in/code", permanent: true },
      { source: "/our-story", destination: "/about", permanent: true },
      { source: "/faq", destination: "/help", permanent: true },
      // Old shop routes
      { source: "/cart", destination: "/bag", permanent: true },
      { source: "/login", destination: "/account/sign-in", permanent: true },
      { source: "/signup", destination: "/account/sign-in", permanent: true },
      { source: "/story", destination: "/about", permanent: true },
      { source: "/checkout/success", destination: "/account/orders", permanent: true },
      { source: "/account/profile/settings", destination: "/account/details", permanent: true },
      { source: "/account/settings", destination: "/account/details", permanent: true },
    ];
  },
};

export default nextConfig;
