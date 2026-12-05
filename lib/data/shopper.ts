import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { FinderAnswers } from "@/lib/domain/finder";

export type Shopper = {
  firstName: string | null;
  /** Saved scent profile (profiles.scent_profile, else the latest saved Finder result), or null. */
  answers: FinderAnswers | null;
  /** Share token of the latest saved Finder result, for "See your results". */
  resultToken: string | null;
};

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined);
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

/** Reads saved answers in the Finder's shape; anything else is ignored. */
export function toAnswers(v: unknown): FinderAnswers | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const a: FinderAnswers = { who: str(o.who), families: strings(o.families), when: str(o.when), strength: str(o.strength), budget: str(o.budget) };
  return a.families?.length || a.when || a.strength || a.budget ? a : null;
}

/** The signed-in shopper's first name and scent profile for the shop chrome and home page; null for guests. Reads through RLS. */
export const getShopper = cache(async (): Promise<Shopper | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const [{ data: profile }, { data: result }] = await Promise.all([
    supabase.from("profiles").select("first_name, scent_profile").eq("id", auth.user.id).maybeSingle(),
    supabase
      .from("finder_results")
      .select("answers, share_token")
      .eq("user_id", auth.user.id)
      .eq("saved", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  return {
    firstName: profile?.first_name?.trim() || null,
    answers: toAnswers(profile?.scent_profile) ?? toAnswers(result?.answers),
    resultToken: result?.share_token ?? null,
  };
});
