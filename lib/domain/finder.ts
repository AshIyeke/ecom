/**
 * Fragrance Finder scoring (pure, unit-testable). Questions come from
 * settings.finder; answers are the option labels the shopper picked.
 * Each in-stock perfume gets a score from family, strength, occasion and
 * budget; we return the best match, two alternates (other brands where
 * possible) and three plain reasons.
 */
export type FinderAnswers = {
  who?: string;
  families?: string[];
  when?: string;
  strength?: string;
  budget?: string;
};

export type FinderProduct = {
  id: string;
  brandSlug: string;
  shelf: "own" | "designer";
  type: string;
  family: { name: string } | null;
  occasions: string[];
  intensity: number | null;
  fromPrice: number | null;
  ratingAvg: number | null;
  stock: "in_stock" | "low_stock" | "sold_out";
};

export const STRENGTHS = ["Close to skin", "Noticed in a room", "Fills the room"];

/** "Under ₦100k" → [0, 100000]; "₦100k to ₦150k" → [100000, 150000]; "Over ₦220k" → [220000, ∞]. */
export function parseBudget(label: string | undefined): [number, number] | null {
  if (!label) return null;
  const nums = [...label.matchAll(/(\d+(?:\.\d+)?)\s*k/gi)].map((m) => Math.round(Number(m[1]) * 1000));
  if (!nums.length) return null;
  if (/under|below/i.test(label)) return [0, nums[0]];
  if (/over|above/i.test(label)) return [nums[0], Number.POSITIVE_INFINITY];
  return nums.length >= 2 ? [nums[0], nums[1]] : null;
}

export function strengthLevel(label: string | undefined): number | null {
  const i = label ? STRENGTHS.indexOf(label) : -1;
  return i === -1 ? null : i + 1;
}

export function scoreProduct(p: FinderProduct, a: FinderAnswers): number {
  let s = 0;
  const fams = a.families ?? [];
  if (fams.length === 0) s += 10;
  else if (p.family && fams.includes(p.family.name)) s += 40;

  const want = strengthLevel(a.strength);
  if (want != null) {
    if (p.intensity == null) s += 6;
    else s += [20, 8, 0][Math.min(Math.abs(p.intensity - want), 2)];
  }

  if (a.when && p.occasions.includes(a.when)) s += 15;

  const band = parseBudget(a.budget);
  if (band && p.fromPrice != null) {
    const [lo, hi] = band;
    if (p.fromPrice >= lo && p.fromPrice <= hi) s += 20;
    else if (p.fromPrice > hi && p.fromPrice <= hi * 1.15) s += 4;
    else if (p.fromPrice < lo && p.fromPrice >= lo * 0.8) s += 8;
    else s -= 25;
  }

  if (p.shelf === "own") s += 4; // the house's own perfumes break ties
  s += (p.ratingAvg ?? 0) * 0.5;
  return s;
}

export function eligible(p: FinderProduct) {
  return p.type === "perfume" && p.stock !== "sold_out" && p.fromPrice != null;
}

/** Best match plus two alternates, preferring brands other than the top pick's. */
export function rankFinder<T extends FinderProduct>(products: T[], a: FinderAnswers): { top: T | null; alternates: T[] } {
  const ranked = products
    .filter(eligible)
    .map((p) => ({ p, s: scoreProduct(p, a) }))
    .sort((x, y) => y.s - x.s || (x.p.fromPrice ?? 0) - (y.p.fromPrice ?? 0));
  const top = ranked[0]?.p ?? null;
  if (!top) return { top: null, alternates: [] };
  const rest = ranked.slice(1).map((r) => r.p);
  const otherBrands = rest.filter((p) => p.brandSlug !== top.brandSlug);
  const alternates: T[] = [];
  const seen = new Set<string>([top.brandSlug]);
  for (const p of otherBrands) {
    if (alternates.length === 2) break;
    if (!seen.has(p.brandSlug)) {
      alternates.push(p);
      seen.add(p.brandSlug);
    }
  }
  for (const p of rest) {
    if (alternates.length === 2) break;
    if (!alternates.includes(p)) alternates.push(p);
  }
  return { top, alternates };
}

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Three short reasons, in the shopper's own words where we can. */
export function reasonsFor(p: FinderProduct, a: FinderAnswers): string[] {
  const out: string[] = [];
  if (p.family && (a.families ?? []).includes(p.family.name)) out.push(`${p.family.name}, the kind of smell you chose.`);
  const want = strengthLevel(a.strength);
  if (want != null && p.intensity != null && Math.abs(p.intensity - want) === 0) out.push(`${STRENGTHS[p.intensity - 1]}, as strong as you asked for.`);
  if (a.when && p.occasions.includes(a.when)) out.push(`Made for ${a.when.toLowerCase()}.`);
  const band = parseBudget(a.budget);
  if (band && p.fromPrice != null && p.fromPrice >= band[0] && p.fromPrice <= band[1]) out.push(`From ${naira(p.fromPrice)}, inside your budget.`);
  if (out.length < 3 && p.ratingAvg && p.ratingAvg >= 4.5) out.push(`Rated ${p.ratingAvg.toFixed(1)} by people who bought it.`);
  if (out.length < 3 && p.shelf === "own") out.push("One of our own perfumes, made in small batches in Lagos.");
  if (out.length < 3 && p.intensity != null) out.push(`${STRENGTHS[p.intensity - 1]}.`);
  return out.slice(0, 3);
}

/** A few words that describe the answers, shown above the results. */
export function profileWords(a: FinderAnswers): string[] {
  const words: string[] = [];
  for (const f of a.families ?? []) words.push(...f.split(" & "));
  if (a.strength) words.push(a.strength === STRENGTHS[0] ? "Quiet" : a.strength === STRENGTHS[2] ? "Bold" : "Present");
  if (a.when) words.push(a.when === "Evenings out" ? "Evening" : a.when === "Special occasions" ? "Occasion" : a.when === "Office" ? "Office" : "Everyday");
  return [...new Set(words)].slice(0, 5);
}

const FAMILY_WORD: Record<string, string> = {
  "Oud & Smoky": "smoky",
  "Warm & Spicy": "warm",
  "Fresh & Woody": "fresh",
  "Sweet & Gourmand": "sweet",
  Floral: "floral",
};
const WHEN_WORDS: Record<string, string> = {
  "Every day": "made for every day",
  Office: "made for the office",
  "Evenings out": "made for evenings",
  "Special occasions": "made for big occasions",
};

/** "Smoky, warm and made for evenings" (Figma 254:1123), from the answers. */
export function profileHeadline(a: FinderAnswers): string {
  const parts = (a.families ?? []).map((f) => FAMILY_WORD[f] ?? f.toLowerCase());
  if (a.when && WHEN_WORDS[a.when]) parts.push(WHEN_WORDS[a.when]);
  else if (a.strength === STRENGTHS[0]) parts.push("close to the skin");
  else if (a.strength === STRENGTHS[2]) parts.push("made to be noticed");
  if (parts.length === 0) return "A little of everything";
  const text = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** One difference between an alternate and the top match: "Pick this one if you lean warm and spicy over smoky." */
export function differenceLine(top: FinderProduct, alt: FinderProduct): string {
  const t = top.family?.name;
  const o = alt.family?.name;
  if (t && o && t !== o) return `Pick this one if you lean ${o.toLowerCase().replace(" & ", " and ")} over ${FAMILY_WORD[t] ?? t.toLowerCase()}.`;
  if (top.intensity != null && alt.intensity != null && top.intensity !== alt.intensity)
    return alt.intensity > top.intensity ? "Pick this one if you want it stronger." : "Pick this one if you want it softer.";
  if (top.fromPrice != null && alt.fromPrice != null && alt.fromPrice < top.fromPrice) return "Pick this one for a lower price.";
  if (alt.shelf !== top.shelf) return alt.shelf === "own" ? "Pick this one for one of our own perfumes." : "Pick this one for a designer name.";
  return "Pick this one for a different take on the same smell.";
}

const FAMILY_NOUN: Record<string, string> = {
  "Oud & Smoky": "smoke",
  "Warm & Spicy": "spice",
  "Fresh & Woody": "fresh wood",
  "Sweet & Gourmand": "sweetness",
  Floral: "flowers",
};
const WHEN_PHRASE: Record<string, string> = {
  "Every day": "every day",
  Office: "the office",
  "Evenings out": "evenings out",
  "Special occasions": "big occasions",
};

/** "You like smoke and spice, mostly for evenings out, between ₦150,000 and ₦220,000." (Figma Home logged in 337:2306), from the saved answers. */
export function profileSentence(a: FinderAnswers): string {
  const likes = (a.families ?? []).map((f) => FAMILY_NOUN[f] ?? f.toLowerCase());
  const parts: string[] = [];
  parts.push(likes.length ? `You like ${likes.length === 1 ? likes[0] : `${likes.slice(0, -1).join(", ")} and ${likes.at(-1)}`}` : "You like a little of everything");
  if (a.when && WHEN_PHRASE[a.when]) parts.push(`mostly for ${WHEN_PHRASE[a.when]}`);
  const band = parseBudget(a.budget);
  if (band) {
    const [lo, hi] = band;
    parts.push(lo === 0 ? `under ${naira(hi)}` : hi === Number.POSITIVE_INFINITY ? `over ${naira(lo)}` : `between ${naira(lo)} and ${naira(hi)}`);
  }
  return `${parts.join(", ")}.`;
}
