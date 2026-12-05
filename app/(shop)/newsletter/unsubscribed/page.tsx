import type { Metadata } from "next";
import Link from "next/link";
import { resubscribeNewsletter } from "@/lib/actions/newsletter";
import hands from "@/public/images/shelves/body-mists-hands.jpg";
import { BTN_OUTLINE, BTN_SOLID, NewsletterView, otherWays } from "../newsletter-view";

export const metadata: Metadata = { title: "You're off the list", robots: { index: false } };

/** Newsletter · Unsubscribed (Figma 603:5739 / 603:5900). With the token, "Subscribe again" turns the same subscription back on. */
export default async function UnsubscribedPage({ searchParams }: { searchParams: Promise<{ invalid?: string; t?: string }> }) {
  const { invalid, t = "" } = await searchParams;
  const token = /^[a-f0-9]{32}$/.test(t) ? t : "";
  return (
    <NewsletterView
      title={invalid ? "We couldn’t find that subscription" : "You’re off the list"}
      text={
        invalid
          ? "It may already be stopped. Signed in? Your email choices are on your alerts page."
          : "No more newsletters from us. You'll still get emails about your orders, and any back-in-stock alert you turned on."
      }
      photo={hands}
      actions={
        <>
          {token ? (
            <form action={resubscribeNewsletter}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className={`${BTN_SOLID} w-full sm:w-auto`}>Subscribe again</button>
            </form>
          ) : (
            <Link href={invalid ? "/account/alerts" : "#newsletter"} className={BTN_SOLID}>{invalid ? "Your email choices" : "Subscribe again"}</Link>
          )}
          <Link href="/" className={BTN_OUTLINE}>Back to the shop</Link>
        </>
      }
      cardsTitle="Other ways to hear first"
      cards={await otherWays()}
    />
  );
}
