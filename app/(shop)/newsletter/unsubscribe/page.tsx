import type { Metadata } from "next";
import Link from "next/link";
import { unsubscribeNewsletter } from "@/lib/actions/newsletter";
import hands from "@/public/images/shelves/body-mists-hands.jpg";
import { BTN_OUTLINE, BTN_SOLID, NewsletterView, otherWays } from "../newsletter-view";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

/** A button rather than a bare link, so mail scanners that open links don't unsubscribe people. Same frame as Unsubscribed (603:5739). */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <NewsletterView
      title="Stop the newsletter?"
      text="One tap and it stops. You'll still get emails about your orders, and any back-in-stock alert you turned on."
      photo={hands}
      actions={
        <>
          <form action={unsubscribeNewsletter}>
            <input type="hidden" name="token" value={token} />
            <button type="submit" className={`${BTN_SOLID} w-full sm:w-auto`}>Unsubscribe</button>
          </form>
          {/^[a-f0-9]{32}$/.test(token) && <Link href={`/newsletter/subscribed?t=${token}`} className={BTN_OUTLINE}>Choose topics instead</Link>}
        </>
      }
      cardsTitle="Other ways to hear first"
      cards={await otherWays()}
    />
  );
}
