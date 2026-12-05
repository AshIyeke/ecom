/** What the newsletter can be about (newsletter_subscribers.topics). An empty list means every topic. */
export const NEWSLETTER_TOPICS = [
  { id: "new_batches", label: "New batches", text: "When a harvest is bottled, you hear before it goes on the shelf. Batches are numbered and sell out.", href: "/our-perfumes", cta: "See our perfumes" },
  { id: "atelier", label: "Atelier evenings", text: "Smelling evenings and new arrivals at the atelier on Awolowo Road, with a date to save.", href: "/contact#visit-the-atelier", cta: "Visit the atelier" },
  { id: "offers", label: "Offers and gift ideas", text: "Quiet sales, layering sets and gift picks before the busy seasons.", href: "/gifts", cta: "See gift ideas" },
] as const;

export type NewsletterTopic = (typeof NEWSLETTER_TOPICS)[number]["id"];
export const TOPIC_IDS: string[] = NEWSLETTER_TOPICS.map((t) => t.id);

/** Topics a subscriber gets: all of them when none were chosen. */
export function topicsOn(saved: string[] | null | undefined): string[] {
  const known = (saved ?? []).filter((t) => TOPIC_IDS.includes(t));
  return known.length ? known : [...TOPIC_IDS];
}
