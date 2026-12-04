import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage, ContentSection } from "@/components/content/content-page";
import { CookieChoicesButton } from "@/components/content/cookie-choices-button";
import { BTN_OUTLINE } from "@/components/content/questions";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "The cookies Oud & Origin uses, what each one does and how long it lasts.",
  alternates: { canonical: "/cookies" },
};

const NECESSARY: [string, string, string][] = [
  ["oo_consent", "Remembers your cookie choices, so we don't ask every time.", "6 months"],
  ["oo_bag", "Keeps your bag while you shop without signing in.", "60 days"],
  ["sb-…-auth-token", "Keeps you signed in to your account.", "Until you sign out"],
  ["oo_signin", "Holds your email between the two sign-in steps.", "30 minutes"],
];

export default function CookiesPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      current="cookies"
      summary={["Essential cookies keep your bag, checkout and sign-in working. They are always on.", "We don’t use analytics or marketing cookies today. If we add them, they stay off until you say yes.", "You can change your choice at any time from Cookies in the footer."]}
      title="Cookie policy"
      updated="3 December 2026"
      intro={<p>Cookies are small files a website keeps in your browser. We use as few as we can.</p>}
      toc={[
        { id: "necessary", label: "Cookies we need" },
        { id: "optional", label: "Optional cookies" },
        { id: "choices", label: "Your choices" },
      ]}
    >
      <ContentSection id="necessary" title="Cookies we need">
        <p>These make the shop work, so they are always on. None of them track you across other sites.</p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Cookies we use">
          <table className="w-full min-w-[560px] text-[14px]">
            <caption className="sr-only">Necessary cookies</caption>
            <thead>
              <tr className="border-b border-line text-left text-[11px] tracking-[0.05em] text-caramel uppercase">
                <th scope="col" className="py-3 pr-4 font-medium">Name</th>
                <th scope="col" className="py-3 pr-4 font-medium">What it does</th>
                <th scope="col" className="py-3 pr-4 font-medium">How long</th>
                <th scope="col" className="py-3 font-medium">Set by</th>
              </tr>
            </thead>
            <tbody>
              {NECESSARY.map(([n, w, l]) => (
                <tr key={n} className="border-b border-line align-top">
                  <th scope="row" className="py-3.5 pr-4 text-left font-medium">{n}</th>
                  <td className="py-3.5 pr-4">{w}</td>
                  <td className="py-3.5 pr-4 text-soft">{l}</td>
                  <td className="py-3.5 text-soft">Oud &amp; Origin</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Your recent searches are kept in your browser&rsquo;s own storage, not a cookie, and never leave your device.</p>
      </ContentSection>

      <ContentSection id="optional" title="Optional cookies">
        <p>
          The cookie banner lets you allow <strong>analytics</strong> (which pages people visit, so we can fix what is slow) and <strong>marketing</strong> (ads for our
          perfumes on other sites). We don&rsquo;t use either today. If we add them, they will only run for people who said yes, and we will list them here first.
        </p>
      </ContentSection>

      <ContentSection id="choices" title="Your choices">
        <p>You can change your mind at any time. Saying no to optional cookies doesn&rsquo;t change what you can buy or how much you pay.</p>
        <p>You can also clear cookies in your browser settings; you will be signed out and your bag emptied if you do.</p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <CookieChoicesButton />
          <Link href="/privacy" className={BTN_OUTLINE}>Read the privacy policy</Link>
        </div>
      </ContentSection>
    </ContentPage>
  );
}
