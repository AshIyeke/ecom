import { describe, expect, it } from "vitest";
import { differenceLine, eligible, profileHeadline, profileSentence, parseBudget, profileWords, rankFinder, reasonsFor, scoreProduct, strengthLevel, type FinderProduct } from "@/lib/domain/finder";

const p = (over: Partial<FinderProduct> & { id: string }): FinderProduct => ({
  brandSlug: "tom-ford",
  shelf: "designer",
  type: "perfume",
  family: { name: "Oud & Smoky" },
  occasions: ["Evenings out"],
  intensity: 3,
  fromPrice: 180_000,
  ratingAvg: null,
  stock: "in_stock",
  ...over,
});

describe("parseBudget", () => {
  it.each([
    ["Under ₦100k", [0, 100_000]],
    ["₦100k to ₦150k", [100_000, 150_000]],
    ["Over ₦220k", [220_000, Number.POSITIVE_INFINITY]],
    ["₦1.5k to ₦2k", [1_500, 2_000]],
  ])("%s", (label, want) => expect(parseBudget(label)).toEqual(want));

  it("ignores labels without amounts", () => {
    expect(parseBudget("Any")).toBeNull();
    expect(parseBudget(undefined)).toBeNull();
  });
});

describe("scoring", () => {
  it("maps strength labels to 1 to 3", () => {
    expect(strengthLevel("Close to skin")).toBe(1);
    expect(strengthLevel("Fills the room")).toBe(3);
    expect(strengthLevel("Loud")).toBeNull();
  });

  it("rewards a family match most", () => {
    const a = { families: ["Oud & Smoky"] };
    expect(scoreProduct(p({ id: "a" }), a)).toBeGreaterThan(scoreProduct(p({ id: "b", family: { name: "Floral" } }), a));
  });

  it("penalises bottles far outside the budget", () => {
    const a = { budget: "Under ₦100k" };
    expect(scoreProduct(p({ id: "a", fromPrice: 90_000 }), a)).toBeGreaterThan(scoreProduct(p({ id: "b", fromPrice: 400_000 }), a) + 40);
  });

  it("leaves out sold-out, unpriced and non-perfume products", () => {
    expect(eligible(p({ id: "a", stock: "sold_out" }))).toBe(false);
    expect(eligible(p({ id: "b", fromPrice: null }))).toBe(false);
    expect(eligible(p({ id: "c", type: "body_mist" }))).toBe(false);
    expect(eligible(p({ id: "d", stock: "low_stock" }))).toBe(true);
  });
});

describe("rankFinder", () => {
  const answers = { families: ["Oud & Smoky"], strength: "Fills the room", when: "Evenings out", budget: "₦150k to ₦220k" };
  const products = [
    p({ id: "tf-1" }),
    p({ id: "tf-2", fromPrice: 190_000 }),
    p({ id: "tf-3", fromPrice: 200_000 }),
    p({ id: "amouage", brandSlug: "amouage", intensity: 2 }),
    p({ id: "creed", brandSlug: "creed", family: { name: "Fresh & Woody" } }),
    p({ id: "gone", brandSlug: "xerjoff", stock: "sold_out" }),
  ];

  it("picks the best match and two alternates from other brands first", () => {
    const r = rankFinder(products, answers);
    expect(r.top?.id).toBe("tf-1");
    expect(r.alternates.map((x) => x.brandSlug)).toEqual(["amouage", "creed"]);
  });

  it("fills alternates from the same brand when it must", () => {
    const r = rankFinder(products.filter((x) => x.brandSlug === "tom-ford"), answers);
    expect(r.alternates.map((x) => x.id)).toEqual(["tf-2", "tf-3"]);
  });

  it("returns nothing when nothing is eligible", () => {
    expect(rankFinder([p({ id: "x", stock: "sold_out" })], answers)).toEqual({ top: null, alternates: [] });
  });

  it("gives at most three reasons in the shopper's words", () => {
    const reasons = reasonsFor(p({ id: "a" }), answers);
    expect(reasons).toHaveLength(3);
    expect(reasons[0]).toBe("Oud & Smoky, the kind of smell you chose.");
    expect(reasons).toContain("Made for evenings out.");
  });

  it("describes the answers in a few words", () => {
    expect(profileWords(answers)).toEqual(["Oud", "Smoky", "Bold", "Evening"]);
  });
});

describe("results copy", () => {
  it("builds the profile headline from the answers", () => {
    expect(profileHeadline({ families: ["Oud & Smoky", "Warm & Spicy"], when: "Evenings out" })).toBe("Smoky, warm and made for evenings");
    expect(profileHeadline({})).toBe("A little of everything");
  });
  it("names one difference for an alternate", () => {
    const base: Omit<FinderProduct, "family"> = { id: "a", brandSlug: "x", shelf: "own", type: "perfume", occasions: [], intensity: 2, fromPrice: 185000, ratingAvg: null, stock: "in_stock" };
    expect(differenceLine({ ...base, family: { name: "Oud & Smoky" } }, { ...base, id: "b", family: { name: "Warm & Spicy" } })).toBe("Pick this one if you lean warm and spicy over smoky.");
    expect(differenceLine({ ...base, family: null }, { ...base, id: "b", family: null, intensity: 3 })).toBe("Pick this one if you want it stronger.");
  });
});

describe("profileSentence", () => {
  it("reads the saved answers back in plain words", () => {
    expect(profileSentence({ families: ["Oud & Smoky", "Warm & Spicy"], when: "Evenings out", budget: "₦150k to ₦220k" }))
      .toBe("You like smoke and spice, mostly for evenings out, between ₦150,000 and ₦220,000.");
  });
  it("handles one family, open budgets and missing answers", () => {
    expect(profileSentence({ families: ["Floral"], budget: "Under ₦100k" })).toBe("You like flowers, under ₦100,000.");
    expect(profileSentence({ budget: "Over ₦220k" })).toBe("You like a little of everything, over ₦220,000.");
  });
});
