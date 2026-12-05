import type { Metadata } from "next";
import { getSettings } from "@/lib/data/settings";
import { getFamilies } from "@/lib/data/catalogue";
import { FinderQuiz } from "./finder-quiz";

export const metadata: Metadata = {
  title: "Scent quiz",
  description: "Five questions, about a minute: we'll pick a perfume for you from our own oud and the designer brands we stock, with samples to try first.",
};

/** Fragrance Finder (Figma 253:1082 / 255:1115, questions 253:1137 / 255:1146). */
export default async function FinderPage() {
  const [settings, families] = await Promise.all([getSettings(), getFamilies()]);
  return <FinderQuiz questions={settings.finder.questions} families={families.map((f) => ({ id: f.id, name: f.name, gem: f.gem }))} />;
}
