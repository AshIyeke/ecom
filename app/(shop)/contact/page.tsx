import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions about an order, a return or which perfume to choose? Write to the Oud & Origin atelier in Ikoyi, Lagos.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const settings = await getSettings();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let name = "";
  let email = "";
  let phone = "";
  if (auth.user) {
    const { data: p } = await supabase.from("profiles").select("first_name, last_name, email, phone").eq("id", auth.user.id).maybeSingle();
    name = [p?.first_name, p?.last_name].filter(Boolean).join(" ");
    email = p?.email ?? auth.user.email ?? "";
    phone = p?.phone ?? "";
  }
  const h = settings.atelier?.hours;
  const safeOrder = order && /^OO-\d{4,7}$/i.test(order) ? order.toUpperCase() : "";

  return (
    <div className="px-edge py-section mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_minmax(0,360px)] lg:gap-24">
      <div>
        <h1 className="text-h2">Contact us</h1>
        <p className="text-body-lg mt-4 max-w-xl text-soft">
          Someone at the atelier reads every message and replies within a working day, usually sooner.
        </p>
        <ContactForm defaults={{ name, email, phone, order: safeOrder, topic: safeOrder ? "order" : "" }} />
      </div>
      <aside className="flex flex-col gap-8 lg:pt-20">
        <div>
          <p className="text-eyebrow">The atelier</p>
          <p className="mt-3 text-body">{settings.atelier?.address}, Lagos</p>
          {h && (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body text-soft">
              <dt>Mon to Fri</dt><dd className="tabular">{h.mon_fri.replace("-", " to ")}</dd>
              <dt>Saturday</dt><dd className="tabular">{h.sat.replace("-", " to ")}</dd>
              <dt>Sunday</dt><dd>{h.sun === "closed" ? "Closed" : h.sun}</dd>
            </dl>
          )}
        </div>
        <div>
          <p className="text-eyebrow">Quicker answers</p>
          <ul className="mt-3 flex flex-col gap-2 text-body">
            <li><Link href="/track" className="underline underline-offset-4">Track an order</Link></li>
            <li><Link href="/account/returns/new" className="underline underline-offset-4">Start a return</Link></li>
            <li><Link href="/delivery" className="underline underline-offset-4">Delivery times and fees</Link></li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
