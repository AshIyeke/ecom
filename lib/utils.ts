import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The custom type utilities in globals.css set font size, so they must not be
// mistaken for text colours (which would drop classes like text-on-ink).
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["hashtag", "h2", "title", "pdp-name", "body-lg", "body", "meta", "eyebrow", "btn-lg", "btn-sm", "price", "logo", "link"] },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
