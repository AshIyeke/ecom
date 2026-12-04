import type { StaticImageData } from "next/image";
import oud from "@/public/images/families/oud-smoky.jpg";
import warm from "@/public/images/families/warm-spicy.jpg";
import fresh from "@/public/images/families/fresh-woody.jpg";
import sweet from "@/public/images/families/sweet-gourmand.jpg";
import floral from "@/public/images/families/floral.jpg";

/** Scent family photos from the design (Home 02 Shop by scent family), keyed by family id. */
export const FAMILY_PHOTOS: Record<string, StaticImageData> = {
  "oud-smoky": oud,
  "warm-spicy": warm,
  "fresh-woody": fresh,
  "sweet-gourmand": sweet,
  floral,
};
