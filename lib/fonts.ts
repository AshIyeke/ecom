import { DM_Sans, Cormorant_Garamond, Danfo, Fraunces, Poppins } from "next/font/google";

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


/**
 * The three faces of the harvest stamp (Figma Brand/Harvest Stamp 119:473), used nowhere else.
 * Not preloaded: the stamp sits on the home hero and our own product pages only.
 */
export const stampSans = Poppins({ variable: "--font-stamp-sans", subsets: ["latin"], weight: ["500"], display: "swap", preload: false });
export const stampSerif = Fraunces({ variable: "--font-stamp-serif", subsets: ["latin"], axes: ["SOFT", "WONK"], display: "swap", preload: false });
export const stampNumber = Danfo({ variable: "--font-stamp-number", subsets: ["latin"], display: "swap", preload: false });

export const fontVars = `${dmSans.variable} ${cormorant.variable} ${stampSans.variable} ${stampSerif.variable} ${stampNumber.variable}`;
