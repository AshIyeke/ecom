import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pendingSignInEmail } from "@/lib/actions/auth";
import { getSettings } from "@/lib/data/settings";
import { CodeForm } from "./code-form";

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } };

export default async function CodePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, email, settings] = await Promise.all([searchParams, pendingSignInEmail(), getSettings()]);
  if (!email) redirect(`/account/sign-in${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  const minutes = settings.sign_in?.code_minutes ?? 10;
  return (
    <div className="px-edge pt-12 pb-section lg:pt-20">
      <div className="mx-auto max-w-[440px]">
        <p className="text-eyebrow">Your account</p>
        <h1 className="mt-3 text-h2">Check your email</h1>
        <p className="mt-4 text-body-lg text-soft">
          We sent a code to <span className="text-ink">{email}</span>. It works for {minutes} minutes. Not there? Look in spam or promotions.
        </p>
        <CodeForm next={next ?? ""} />
        <p className="mt-8 text-body">
          <Link href={`/account/sign-in${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="underline underline-offset-4">
            Use a different email
          </Link>
        </p>
      </div>
    </div>
  );
}
