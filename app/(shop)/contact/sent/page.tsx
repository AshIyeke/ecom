import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Message sent", robots: { index: false } };

export default function ContactSentPage() {
  return (
    <div className="px-edge py-section mx-auto max-w-2xl">
      <p className="text-eyebrow">Contact</p>
      <h1 className="text-h2 mt-3">We have your message</h1>
      <p className="text-body-lg mt-4 text-soft">We&rsquo;ve emailed you a copy. Someone from the atelier will reply within a working day.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild><Link href="/">Back to the shop</Link></Button>
        <Button asChild variant="secondary"><Link href="/track">Track an order</Link></Button>
      </div>
    </div>
  );
}
