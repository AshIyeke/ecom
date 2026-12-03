import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const GUEST_COOKIE = "oo_bag";

/**
 * Finds the open cart for this visitor: the signed-in user's cart, else the guest
 * cart named by the httpOnly cookie. Reads go through the service role because
 * guests have no auth.uid(); ownership is decided here, never by the browser.
 */
export async function findOpenCartId(): Promise<string | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) {
    const { data } = await supabaseAdmin
      .from("carts")
      .select("id")
      .eq("user_id", auth.user.id)
      .is("converted_order_id", null)
      .maybeSingle();
    if (data) return data.id;
  }
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!token) return null;
  const { data } = await supabaseAdmin
    .from("carts")
    .select("id")
    .eq("guest_token", token)
    .is("converted_order_id", null)
    .maybeSingle();
  return data?.id ?? null;
}

export async function getBagCount(): Promise<number> {
  const id = await findOpenCartId();
  if (!id) return 0;
  const { data } = await supabaseAdmin.from("cart_lines").select("qty").eq("cart_id", id);
  return (data ?? []).reduce((n, l) => n + l.qty, 0);
}
