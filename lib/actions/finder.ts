"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCatalogue } from "@/lib/data/catalogue";
import { getSettings } from "@/lib/data/settings";
import { profileWords, rankFinder, reasonsFor, type FinderAnswers } from "@/lib/domain/finder";

/** Checks every answer against the questions in settings, scores, saves, opens the results. */
export async function finishFinder(raw: Record<string, string | string[]>): Promise<{ error: string } | void> {
  const settings = await getSettings();
  const answers: FinderAnswers = {};
  for (const q of settings.finder.questions) {
    const v = raw[q.id];
    if (q.multi) {
      const list = (Array.isArray(v) ? v : v ? [v] : []).filter((x) => q.options.includes(x));
      (answers as Record<string, unknown>)[q.id] = list;
    } else if (typeof v === "string" && q.options.includes(v)) {
      (answers as Record<string, unknown>)[q.id] = v;
    }
  }

  const products = await getCatalogue();
  const { top, alternates } = rankFinder(products, answers);
  if (!top) return { error: "Nothing on the shelf matches yet. Try a wider budget." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabaseAdmin
    .from("finder_results")
    .insert({
      user_id: auth.user?.id ?? null,
      answers: answers as never,
      profile_words: profileWords(answers),
      top_product_id: top.id,
      alternate_ids: alternates.map((p) => p.id),
      reasons: reasonsFor(top, answers),
    })
    .select("share_token")
    .single();
  if (error) {
    console.error("finder insert", error);
    return { error: "We couldn't save your answers. Try again." };
  }
  redirect(`/finder/results?r=${data.share_token}`);
}

/** "Save my results": ties a result to the signed-in shopper (guests sign in first and come back). */
export async function saveFinderResult(form: FormData): Promise<void> {
  const token = String(form.get("r") ?? "");
  if (!/^[a-f0-9]{18}$/.test(token)) return;
  const back = `/finder/results?r=${token}`;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/account/sign-in?next=${encodeURIComponent(back)}`);
  const { data: saved } = await supabaseAdmin
    .from("finder_results")
    .update({ user_id: auth.user.id, saved: true })
    .eq("share_token", token)
    .or(`user_id.is.null,user_id.eq.${auth.user.id}`)
    .select("answers")
    .maybeSingle();
  // The saved answers become the shopper's scent profile ("Picked for you" on the home page).
  if (saved?.answers) await supabaseAdmin.from("profiles").update({ scent_profile: saved.answers }).eq("id", auth.user.id);
  redirect(back);
}
