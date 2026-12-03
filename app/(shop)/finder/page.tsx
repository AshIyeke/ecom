import type { Metadata } from "next";
import { getSettings } from "@/lib/data/settings";
import { FinderQuiz } from "./finder-quiz";

export const metadata: Metadata = {
  title: "Scent quiz",
  description: "Five questions, about a minute: we'll pick a perfume for you from our own oud and the designer brands we stock.",
};

export default async function FinderPage() {
  const settings = await getSettings();
  return (
    <div className="px-edge py-section mx-auto max-w-3xl">
      <p className="text-eyebrow">Scent quiz</p>
      <h1 className="text-h2 mt-3">Find your perfume</h1>
      <p className="text-body-lg mt-4 max-w-xl text-soft">Five questions, about a minute. We&rsquo;ll pick one bottle and two others worth trying.</p>
      <FinderQuiz questions={settings.finder.questions} />
    </div>
  );
}
