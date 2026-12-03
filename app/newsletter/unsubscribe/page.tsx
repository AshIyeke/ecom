import type { Metadata } from "next";
import { unsubscribeNewsletter } from "@/lib/actions/newsletter";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

/** A button rather than a bare link, so mail scanners that open links don't unsubscribe people. */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <div className="px-edge py-section mx-auto max-w-2xl">
      <p className="text-eyebrow">Letters from the house</p>
      <h1 className="text-h2 mt-3">Stop the newsletter?</h1>
      <p className="text-body-lg mt-4 text-soft">You&rsquo;ll still get emails about your orders.</p>
      <form action={unsubscribeNewsletter} className="mt-8">
        <input type="hidden" name="token" value={token} />
        <Button type="submit">Unsubscribe</Button>
      </form>
    </div>
  );
}
