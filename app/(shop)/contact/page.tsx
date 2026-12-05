import type { Metadata } from "next";
import { ContactView } from "./contact-view";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions about an order, a return or which perfume to choose? Write to the Oud & Origin atelier in Ikoyi, Lagos.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ order?: string; find?: string }> }) {
  const { order, find } = await searchParams;
  return <ContactView order={order} find={find} />;
}
