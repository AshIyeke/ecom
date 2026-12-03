import type { Metadata } from "next";
import Link from "next/link";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track an order", description: "Check where your Oud & Origin order is with your order number and email." };

export default function TrackPage() {
  return (
    <div className="px-edge py-section mx-auto max-w-4xl">
      <h1 className="text-h2">Track an order</h1>
      <p className="text-body-lg mt-4 mb-10 max-w-xl text-soft">
        Use the order number from your confirmation email. Signed in? Your orders are in <Link href="/account/orders" className="text-ink underline underline-offset-2">your account</Link>.
      </p>
      <TrackForm />
    </div>
  );
}
