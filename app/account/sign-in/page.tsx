import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in or join", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="px-edge pt-12 pb-section lg:pt-20">
      <div className="mx-auto max-w-[440px]">
        <p className="text-eyebrow">Your account</p>
        <h1 className="mt-3 text-h2">Sign in or join</h1>
        <p className="mt-4 text-body-lg text-soft">
          No password. Enter your email and we&rsquo;ll send you a code. New here? The same code opens your account.
        </p>
        <SignInForm next={next ?? ""} />
        <ul className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-meta font-normal text-soft">
          <li>Orders placed as a guest with this email appear in your account.</li>
          <li>Save addresses, follow your orders and start returns.</li>
        </ul>
      </div>
    </div>
  );
}
