import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="px-edge py-section mx-auto flex max-w-2xl flex-col items-start">
      <p className="text-eyebrow">404</p>
      <h1 className="text-h2 mt-3">This page isn&rsquo;t on the shelf</h1>
      <p className="text-body-lg mt-4 text-soft">The link may be old, or the perfume has moved. Try the shop or search instead.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild><Link href="/shop">Shop all</Link></Button>
        <Button asChild variant="secondary"><Link href="/search">Search</Link></Button>
      </div>
    </section>
  );
}
