import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Unsubscribed", robots: { index: false } };

export default async function UnsubscribedPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const { invalid } = await searchParams;
  return (
    <div className="px-edge py-section mx-auto max-w-2xl">
      <p className="text-eyebrow">Letters from the house</p>
      <h1 className="text-h2 mt-3">{invalid ? "We couldn't find that subscription" : "You're unsubscribed"}</h1>
      <p className="text-body-lg mt-4 text-soft">
        {invalid
          ? "It may already be stopped. Signed in? Change emails any time in your details."
          : "No more newsletters. Changed your mind? Sign up again at the bottom of any page."}
      </p>
      <p className="mt-6 text-body"><Link href="/account/details" className="underline underline-offset-4">Your email preferences</Link></p>
    </div>
  );
}
