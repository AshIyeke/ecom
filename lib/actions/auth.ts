"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data/settings";
import { GUEST_COOKIE } from "@/lib/data/bag";
import { after } from "next/server";
import { enqueue, processOutbox } from "@/lib/notify/send";
import { RESEND_AFTER_S, SIGN_IN_CODE_LENGTH } from "@/lib/auth/code";

/** Holds the email between the two sign-in steps. httpOnly, short-lived. */
const SIGNIN_COOKIE = "oo_signin";

export type SignInState = { status: "idle" | "error" | "sent"; message?: string; email?: string };

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

/** Only same-site paths, never `//host` or absolute URLs. */
function safeNext(raw: unknown): string {
  const s = typeof raw === "string" ? raw : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/account";
}

async function sendCode(email: string): Promise<string | null> {
  const { data: row } = await supabaseAdmin.from("otp_attempts").select("code_sent_at, locked_until").eq("email", email).maybeSingle();
  if (row?.locked_until && new Date(row.locked_until) > new Date()) {
    return "Too many tries. Wait a few minutes, then ask for a new code.";
  }
  if (row && Date.now() - new Date(row.code_sent_at).getTime() < RESEND_AFTER_S * 1000) {
    // A code went out moments ago: keep it rather than send another.
    return null;
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    console.error("signInWithOtp", error.status, error.message);
    if (error.status === 429) return "We've sent a lot of codes just now. Try again in a minute.";
    return "We couldn't send a code just now. Try again in a minute.";
  }
  await supabaseAdmin
    .from("otp_attempts")
    .upsert({ email, attempts: 0, code_sent_at: new Date().toISOString(), locked_until: null });
  return null;
}

/** Step 1: email → code sent → code page. */
export async function requestSignInCode(_: SignInState, form: FormData): Promise<SignInState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const email = parsed.data;
  const problem = await sendCode(email);
  if (problem) return { status: "error", message: problem, email };

  (await cookies()).set(SIGNIN_COOKIE, email, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/account/sign-in", maxAge: 60 * 30 });
  const next = safeNext(form.get("next"));
  redirect(`/account/sign-in/code${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`);
}

export async function resendSignInCode(): Promise<SignInState> {
  const email = (await cookies()).get(SIGNIN_COOKIE)?.value;
  if (!email) return { status: "error", message: "Start again with your email." };
  const { data: row } = await supabaseAdmin.from("otp_attempts").select("code_sent_at").eq("email", email).maybeSingle();
  if (row && Date.now() - new Date(row.code_sent_at).getTime() < RESEND_AFTER_S * 1000) {
    return { status: "error", message: "We sent one less than a minute ago. Give it a moment, and check spam." };
  }
  const problem = await sendCode(email);
  if (problem) return { status: "error", message: problem };
  return { status: "sent", message: `New code sent to ${email}.` };
}

/** Email kept between steps, for the code page to show. */
export async function pendingSignInEmail(): Promise<string | null> {
  return (await cookies()).get(SIGNIN_COOKIE)?.value ?? null;
}

/** When the pending code went out (for the "Resend code in 0:42" timer). */
export async function pendingCodeSentAt(): Promise<string | null> {
  const email = (await cookies()).get(SIGNIN_COOKIE)?.value;
  if (!email) return null;
  const { data } = await supabaseAdmin.from("otp_attempts").select("code_sent_at").eq("email", email).maybeSingle();
  return data?.code_sent_at ?? null;
}

/**
 * Step 2: check the code. Three tries per code and codes last the minutes in
 * settings; both are enforced here as well as by Supabase.
 */
export async function verifySignInCode(_: SignInState, form: FormData): Promise<SignInState> {
  const jar = await cookies();
  const email = jar.get(SIGNIN_COOKIE)?.value;
  if (!email) return { status: "error", message: "Start again with your email." };
  const code = String(form.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== SIGN_IN_CODE_LENGTH) return { status: "error", message: `Enter the ${SIGN_IN_CODE_LENGTH}-digit code from the email.` };

  const settings = await getSettings();
  const tries = settings.sign_in?.tries ?? 3;
  const minutes = settings.sign_in?.code_minutes ?? 10;

  const { data: row } = await supabaseAdmin.from("otp_attempts").select("attempts, code_sent_at").eq("email", email).maybeSingle();
  if (!row) return { status: "error", message: "That code has expired. Send a new one." };
  if (row.attempts >= tries) return { status: "error", message: "That's three wrong tries. Send a new code." };
  if (Date.now() - new Date(row.code_sent_at).getTime() > minutes * 60_000) {
    return { status: "error", message: "That code has expired. Send a new one." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  if (error || !data.user) {
    const attempts = row.attempts + 1;
    await supabaseAdmin
      .from("otp_attempts")
      .update({ attempts, locked_until: attempts >= tries ? new Date(Date.now() + 5 * 60_000).toISOString() : null })
      .eq("email", email);
    const left = tries - attempts;
    return {
      status: "error",
      message: left > 0 ? `That code doesn't match. ${left} ${left === 1 ? "try" : "tries"} left.` : "That's three wrong tries. Send a new code.",
    };
  }

  const userId = data.user.id;
  await supabaseAdmin.from("otp_attempts").delete().eq("email", email);
  // Guest orders placed with this email become theirs (email ownership is now proven).
  await supabaseAdmin.rpc("link_guest_orders", { p_user_id: userId });
  // Bring the guest bag along.
  const guest = jar.get(GUEST_COOKIE)?.value;
  if (guest) {
    await supabaseAdmin.rpc("merge_guest_cart", { p_guest_token: guest, p_user_id: userId });
    jar.delete(GUEST_COOKIE);
  }
  jar.delete({ name: SIGNIN_COOKIE, path: "/account/sign-in" });

  // First sign-in of a new account: one welcome email (deduped per user, so never twice).
  if (Date.now() - new Date(data.user.created_at).getTime() < 24 * 3600_000) {
    const { data: prof } = await supabaseAdmin.from("profiles").select("first_name").eq("id", userId).maybeSingle();
    await enqueue({ template: "welcome", payload: { first_name: prof?.first_name ?? null }, email, userId, dedupe: `welcome:${userId}` });
    after(() => processOutbox().catch((e) => console.error("outbox", e)));
  }

  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
