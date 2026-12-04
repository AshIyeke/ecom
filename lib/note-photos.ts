import type { StaticImageData } from "next/image";
import saffron from "@/public/images/notes/saffron.jpg";
import honey from "@/public/images/notes/honey.jpg";
import leather from "@/public/images/notes/leather.jpg";
import birch from "@/public/images/notes/birch.jpg";
import smoke from "@/public/images/notes/smoke.jpg";
import agarwood from "@/public/images/notes/agarwood.jpg";

/** Ingredient photos from the design (Product v5 "Ingredient photos" 169:2651), matched to notes by word. */
const PHOTOS: { test: RegExp; label: string; src: StaticImageData }[] = [
  { test: /saffron/i, label: "Saffron", src: saffron },
  { test: /honey/i, label: "Honey", src: honey },
  { test: /leather/i, label: "Leather", src: leather },
  { test: /birch/i, label: "Birch bark", src: birch },
  { test: /smoke|smoky/i, label: "Smoke", src: smoke },
  { test: /agarwood|\boud\b/i, label: "Agarwood", src: agarwood },
];

export function notePhotos(notes: string[]) {
  const out: { label: string; src: StaticImageData }[] = [];
  for (const n of notes) for (const p of PHOTOS) if (p.test.test(n) && !out.some((o) => o.label === p.label)) out.push(p);
  return out;
}

/** Gem colour for a note chip (Figma Product v5 "Key notes"): warm gold for resins and sweets, brown for leather, grey for woods and smoke, oud brown for agarwood. Falls back to the family gem. */
const GEMS: { test: RegExp; color: string }[] = [
  { test: /agarwood|oud/i, color: "#4a2a1a" },
  { test: /leather|tobacco|suede/i, color: "#8b5a3c" },
  { test: /birch|smoke|smoky|incense|wood|cedar|vetiver|patchouli/i, color: "#7a756d" },
  { test: /saffron|honey|vanilla|amber|caramel|tonka|benzoin/i, color: "#d9a441" },
  { test: /rose|jasmine|iris|tuberose|orange blossom|neroli|violet/i, color: "#d88ba0" },
  { test: /bergamot|lemon|mint|green|tea|fig|grapefruit/i, color: "#6e8b5a" },
];

export function noteGem(note: string, fallback?: string) {
  return GEMS.find((g) => g.test.test(note))?.color ?? fallback ?? "#4a2a1a";
}
