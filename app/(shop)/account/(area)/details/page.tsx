import type { Metadata } from "next";
import { getProfile } from "@/lib/data/account";
import { ConsentForm, DeleteAccount, DetailsForm } from "@/components/account/details-forms";

export const metadata: Metadata = { title: "Your details", robots: { index: false } };

export default async function DetailsPage() {
  const profile = await getProfile();
  return (
    <>
      <h1 className="text-h2">Your details</h1>
      <section className="mt-8" aria-labelledby="about-you">
        <h2 id="about-you" className="mb-5 text-btn-lg">About you</h2>
        <DetailsForm profile={profile} />
      </section>
      <section className="mt-12 border-t border-line pt-10" aria-labelledby="messages">
        <h2 id="messages" className="mb-5 text-btn-lg">Messages</h2>
        <ConsentForm profile={profile} />
      </section>
      <section className="mt-12 border-t border-line pt-10" aria-labelledby="delete">
        <h2 id="delete" className="mb-2 text-btn-lg">Delete your account</h2>
        <p className="mb-5 text-body text-soft">You can also ask us to send you a copy of what we hold about you first.</p>
        <DeleteAccount />
      </section>
    </>
  );
}
