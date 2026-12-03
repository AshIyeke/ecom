// Dev only: issue a sign-in code for a sample (@example.com) account without sending email.
// npx tsx scripts/dev-sign-in-code.mts ada@example.com
// Then open /account/sign-in, and the code page accepts the printed code. Refuses real addresses.
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!email.endsWith("@example.com")) {
  console.error("Only sample @example.com accounts.");
  process.exit(1);
}
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
if (error) throw error;
await admin.from("otp_attempts").upsert({ email, attempts: 0, code_sent_at: new Date().toISOString(), locked_until: null });
console.log(data.properties.email_otp);
