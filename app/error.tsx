"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({ reset, error }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="px-edge py-section mx-auto flex max-w-2xl flex-col items-start">
      <p className="text-eyebrow">Something went wrong</p>
      <h1 className="text-h2 mt-3">We couldn&rsquo;t load this page</h1>
      <p className="text-body-lg mt-4 text-soft">
        Your bag is safe. Try again, and if it keeps happening, message us and quote {error.digest ? <b className="font-medium">{error.digest}</b> : "the time you saw this"}.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="secondary"><Link href="/contact">Contact us</Link></Button>
      </div>
    </section>
  );
}
