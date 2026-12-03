import { getSettings } from "@/lib/data/settings";

export const metadata = { title: "Back shortly", robots: { index: false } };

export default async function Maintenance() {
  const settings = await getSettings().catch(() => null);
  return (
    <section className="bg-peach px-edge py-section min-h-[60vh]">
      <p className="text-eyebrow">Oud &amp; Origin</p>
      <h1 className="text-h2 mt-3 max-w-2xl">{settings?.maintenance?.message ?? "We are making a few changes. Back shortly."}</h1>
      <p className="text-body-lg mt-4 max-w-xl text-soft">Orders already placed are going out as normal. For anything urgent, message us on WhatsApp.</p>
    </section>
  );
}
