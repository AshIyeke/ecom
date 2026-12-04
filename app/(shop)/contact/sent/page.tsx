import type { Metadata } from "next";
import { ContactView } from "../contact-view";

export const metadata: Metadata = { title: "Message sent", robots: { index: false } };

export default function ContactSentPage() {
  return <ContactView sent />;
}
