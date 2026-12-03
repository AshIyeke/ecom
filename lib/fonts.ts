import { DM_Sans, Cormorant_Garamond } from "next/font/google";

/** Shared by both root layouts (shop and admin) and the site-wide 404. */
export const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

export const fontVars = `${dmSans.variable} ${cormorant.variable}`;
