import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Anonymous client with no cookies: for public catalogue and content reads that
 * can be cached and shared between visitors. RLS applies as for anyone.
 */
export const supabasePublic = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  { auth: { autoRefreshToken: false, persistSession: false } },
);
