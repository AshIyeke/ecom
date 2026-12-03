"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Records the cookie choice in consent_log (NDPA: who agreed to what, when, where). */
export async function saveCookieConsent(choice: { analytics: boolean; marketing: boolean }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  await supabaseAdmin.from("consent_log").insert([
    { user_id: data.user?.id ?? null, purpose: "cookies_analytics", granted: !!choice.analytics, source: "cookie_banner" },
    { user_id: data.user?.id ?? null, purpose: "cookies_marketing", granted: !!choice.marketing, source: "cookie_banner" },
  ]);
}
