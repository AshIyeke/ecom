import type { StaticImageData } from "next/image";
import resin from "@/public/images/notes/resin.jpg";
import incense from "@/public/images/notes/incense.jpg";
import burningWood from "@/public/images/notes/burning-wood.jpg";
import saffron from "@/public/images/notes/saffron.jpg";
import leather from "@/public/images/notes/leather.jpg";
import honey from "@/public/images/notes/honey.jpg";
import birch from "@/public/images/notes/birch.jpg";
import amber from "@/public/images/about/amber-resin.jpg";

type Note = { name: string; line: string; short: string; photo?: StaticImageData };

/**
 * Copy for the scent family pages (Figma Oud & Smoky 272:1441 / 273:1454). The families table holds only names and gems,
 * so the words live here. Note photos are shown only when every note in a family has one.
 */
export const FAMILY_CONTENT: Record<string, {
  /** "Oud and smoky" for headings and sentences. */
  plain: string;
  lede: string;
  feel: string;
  feelShort: string;
  notes: Note[];
  newTo: string;
  ladder: { title: string; steps: [string, string, string] };
  /** Line on the "try these families" card when this family is suggested. */
  teaser: string;
  close: [string, string];
  closeTitle: string;
}> = {
  "oud-smoky": {
    plain: "Oud and smoky",
    lede: "Agarwood, incense and wood smoke.",
    feel: "Dark, dry and warm. It lasts on skin and fabric, so two sprays is usually enough.",
    feelShort: "Dark, dry and warm. Two sprays is usually enough.",
    notes: [
      { name: "Resin", line: "Sticky and sweet underneath, the base most oud sits on.", short: "Sticky and sweet underneath.", photo: resin },
      { name: "Incense", line: "The dry, church-like smoke you notice first.", short: "The dry smoke you notice first.", photo: incense },
      { name: "Burning wood", line: "Like a burner left going in the room after the guests leave.", short: "A burner left going in the room.", photo: burningWood },
    ],
    newTo: "New to oud?",
    ladder: { title: "Start soft, then go darker", steps: ["Softest", "In between", "Darkest"] },
    teaser: "Agarwood, incense and smoke. Darker and drier.",
    close: ["warm-spicy", "sweet-gourmand"],
    closeTitle: "If you like oud, try these families",
  },
  "warm-spicy": {
    plain: "Warm and spicy",
    lede: "Saffron, amber, leather and spice.",
    feel: "Rich and close to the skin at first, then it opens up. Good from evening into the night.",
    feelShort: "Rich, then it opens up. Good for evenings.",
    notes: [
      { name: "Saffron", line: "Bright, a little metallic, the spice that lifts the rest.", short: "The spice that lifts the rest.", photo: saffron },
      { name: "Amber", line: "Soft resin warmth that stays on the skin for hours.", short: "Soft resin warmth that stays.", photo: amber },
      { name: "Leather", line: "Smooth and smoky, like a worn jacket.", short: "Smooth, like a worn jacket.", photo: leather },
    ],
    newTo: "New to warm and spicy?",
    ladder: { title: "Start light, then go richer", steps: ["Lightest", "In between", "Richest"] },
    teaser: "Saffron, amber and spice. Warmer and less smoky.",
    close: ["oud-smoky", "sweet-gourmand"],
    closeTitle: "If you like warm and spicy, try these families",
  },
  "fresh-woody": {
    plain: "Fresh and woody",
    lede: "Citrus, cedar, green notes and clean woods.",
    feel: "Light and easy in the Lagos heat. Wear it to work and top it up in the afternoon.",
    feelShort: "Light and easy in the heat. Good for daytime.",
    notes: [
      { name: "Citrus", line: "Bergamot and lemon peel, the bright opening.", short: "The bright opening." },
      { name: "Cedar", line: "Dry, pencil-shaving wood that keeps it clean.", short: "Dry wood that keeps it clean." },
      { name: "Birch bark", line: "A soft smoky edge under the green.", short: "A soft smoky edge.", photo: birch },
    ],
    newTo: "New to fresh and woody?",
    ladder: { title: "Start light, then go deeper", steps: ["Lightest", "In between", "Deepest"] },
    teaser: "Citrus, cedar and green notes. Lighter, for daytime.",
    close: ["floral", "warm-spicy"],
    closeTitle: "If you like fresh and woody, try these families",
  },
  "sweet-gourmand": {
    plain: "Sweet and gourmand",
    lede: "Vanilla, honey, caramel and soft musk.",
    feel: "Warm, sweet and easy to like. Wear a mist on its own or under one of our perfumes.",
    feelShort: "Warm, sweet and easy to like.",
    notes: [
      { name: "Vanilla", line: "Creamy and warm, the note most people know first.", short: "Creamy and warm." },
      { name: "Honey", line: "Thick and golden, sweeter than vanilla.", short: "Thick and golden.", photo: honey },
      { name: "Caramel", line: "Burnt sugar that turns soft on the skin.", short: "Burnt sugar, soft on skin." },
    ],
    newTo: "New to sweet scents?",
    ladder: { title: "Start soft, then go sweeter", steps: ["Softest", "In between", "Sweetest"] },
    teaser: "Vanilla, honey and caramel. Wear a Kayali mist under oud.",
    close: ["oud-smoky", "floral"],
    closeTitle: "If you like sweet scents, try these families",
  },
  floral: {
    plain: "Floral",
    lede: "Rose, jasmine, orange blossom and petals.",
    feel: "Soft or bright depending on the flower. Easy to layer with a woody base.",
    feelShort: "Soft or bright, easy to layer.",
    notes: [
      { name: "Rose", line: "Full and a little jammy, from Taif to Turkey.", short: "Full and a little jammy." },
      { name: "Jasmine", line: "Heady and warm, strongest at night.", short: "Heady, strongest at night." },
      { name: "Orange blossom", line: "Clean and sunny, with a touch of honey.", short: "Clean and sunny." },
    ],
    newTo: "New to florals?",
    ladder: { title: "Start soft, then go fuller", steps: ["Softest", "In between", "Fullest"] },
    teaser: "Rose, jasmine and petals. Softer, easy to layer.",
    close: ["sweet-gourmand", "fresh-woody"],
    closeTitle: "If you like florals, try these families",
  },
};
