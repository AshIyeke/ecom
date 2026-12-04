import { cn } from "@/lib/utils";

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/**
 * #OudAndOrigin band with the three promises (Figma Home 09, Product 05): peach, flat.
 * There is no shop Instagram handle yet, so the button opens the tag page.
 */
export function HashtagBand({ samples }: { samples: number }) {
  return (
    <section className="flex flex-col gap-10 bg-peach px-4 pt-12 lg:gap-[72px] lg:px-12 lg:pt-24">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2.5 lg:gap-4">
          <p className="text-[12px] font-medium tracking-[0.06em] text-caramel uppercase">On Instagram</p>
          <p className="text-hashtag" data-reveal>#OudAndOrigin</p>
        </div>
        <div className="flex flex-col gap-6 lg:w-[340px] lg:pb-3.5">
          <p className="text-body-lg text-soft">Wearing one of ours? Post it with the tag. With your OK, we share favourites here and on our Instagram.</p>
          <a
            href="https://www.instagram.com/explore/tags/oudandorigin/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg text-ink transition-colors hover:bg-ink hover:text-on-ink lg:self-start"
          >
            See the tag on Instagram
          </a>
        </div>
      </div>
      <ul className="flex flex-col border-t border-ink/20 lg:flex-row">
        {["Same-day delivery in Lagos", `${WORDS[samples] ?? samples} free samples with every order`, "Card, transfer or USSD"].map((t, i) => (
          <li
            key={t}
            className={cn(
              "py-4 text-[12px] font-medium tracking-[0.06em] uppercase lg:flex-1 lg:py-7 lg:text-center",
              i > 0 && "border-t border-ink/20 lg:border-t-0 lg:border-l",
            )}
          >
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
