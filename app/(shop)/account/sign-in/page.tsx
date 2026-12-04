import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "./sign-in-form";
import { SignInFrame } from "./sign-in-frame";

export const metadata: Metadata = { title: "Sign in or join", robots: { index: false } };

/** Sign in or join (Figma 205:492 / 206:505). Email code only: no passwords, phone or Google (store decision). */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  return (
    <SignInFrame>
      <h1 className="text-[26px] font-light tracking-[0.03em] uppercase lg:text-[36px]">
        <span className="font-semibold">Sign in</span> or join
      </h1>
      <p className="text-[15px] leading-[1.55] text-soft">
        One account for your orders, saved bottles and addresses. No password needed: we send you a code.
      </p>
      <SignInForm next={next ?? ""} email={email} />
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-[13px] text-soft">New here? The same code creates your account. Orders you placed as a guest with this email join it too.</p>
        <p className="text-[12px] text-soft">
          By continuing you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-ink">Terms</Link> and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy policy</Link>.
        </p>
      </div>
    </SignInFrame>
  );
}
