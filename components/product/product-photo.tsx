"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * next/image for product photos that falls back to the house mark when the
 * photo can't load (a brand CDN link that has gone, for example), instead of
 * leaving an empty box. Same props as next/image; `mark` is the placeholder text.
 */
export function ProductPhoto({ mark = "O&O", ...props }: ImageProps & { mark?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden
        data-mark={mark}
        className="absolute inset-0 flex items-center justify-center text-logo text-soft/40 before:content-[attr(data-mark)]"
      />
    );
  }
  // eslint-disable-next-line jsx-a11y/alt-text -- alt is passed through in props
  return <Image {...props} onError={() => setFailed(true)} />;
}
