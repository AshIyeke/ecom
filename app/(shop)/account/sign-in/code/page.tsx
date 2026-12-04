import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pendingCodeSentAt, pendingSignInEmail } from "@/lib/actions/auth";
import { getSettings } from "@/lib/data/settings";
import { SIGN_IN_CODE_LENGTH } from "@/lib/auth/code";
import { SignInFrame } from "../sign-in-frame";
import { CodeForm } from "./code-form";

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } };

/** Enter your code (Figma 206:563 / 597:5450). */
export default async function CodePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, email, sentAt, settings] = await Promise.all([searchParams, pendingSignInEmail(), pendingCodeSentAt(), getSettings()]);
  const back = `/account/sign-in${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  if (!email) redirect(back);
  const minutes = settings.sign_in?.code_minutes ?? 10;
  return (
    <SignInFrame photoOnPhone={false}>
      <Link href={back} className="self-start text-[11px] font-medium tracking-[0.04em] text-soft uppercase underline underline-offset-2">
        Back
      </Link>
      <h1 className="text-[22px] font-light tracking-[0.03em] uppercase lg:text-[36px]">
        <span className="font-semibold">Enter</span> your code
      </h1>
      <p className="text-[14px] leading-[1.55] text-soft lg:text-[15px]">
        We sent a {SIGN_IN_CODE_LENGTH}-digit code to {email}. It works for {minutes} minutes. Not there? Look in spam or promotions.
      </p>
      <CodeForm next={next ?? ""} sentAt={sentAt} changeHref={back} />
    </SignInFrame>
  );
}
