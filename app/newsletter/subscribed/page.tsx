import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "You're subscribed", robots: { index: false } };

export default async function SubscribedPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const { invalid } = await searchParams;
  return (
    <div className="px-edge py-section mx-auto max-w-2xl">
      <p className="text-eyebrow">Letters from the house</p>
      {invalid ? (
        <>
          <h1 className="text-h2 mt-3">That link has expired</h1>
          <p className="text-body-lg mt-4 text-soft">Sign up again from the bottom of any page and we&rsquo;ll send a fresh one.</p>
        </>
      ) : (
        <>
          <h1 className="text-h2 mt-3">You&rsquo;re on the list</h1>
          <p className="text-body-lg mt-4 text-soft">About once a month: new harvests, restocks and quiet sales. Every email has a one-tap unsubscribe.</p>
        </>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild><Link href="/our-perfumes">See our perfumes</Link></Button>
        <Button asChild variant="secondary"><Link href="/">Home</Link></Button>
      </div>
    </div>
  );
}
