"use client";

import { useRef, useState } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import { cn } from "@/lib/utils";

type Img = { url: string; alt: string | null; credit: string | null };

/**
 * Product hero photos (Figma Product v5 168:2641 / 170:2654): blush panel, our own photos zoomed
 * in on the bottle under a peach glow, brand cut-outs multiplied onto the blush. Swipe or use
 * the arrow keys; the thin bar at the foot shows where you are.
 */
export function PdpPhotos({ images, name, mark, children }: { images: Img[]; name: string; mark: string; children?: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const n = Math.max(images.length, 1);
  const glow = images[0]?.url.startsWith("/") ?? false;

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth * Math.max(0, Math.min(n - 1, i)), behavior: "smooth" });
  };

  return (
    <div className="relative h-[480px] overflow-hidden bg-blush lg:h-[900px]">
      <div
        ref={track}
        tabIndex={images.length > 1 ? 0 : -1}
        aria-roledescription="carousel"
        aria-label={`Photos of ${name}`}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(active + 1);
          if (e.key === "ArrowLeft") go(active - 1);
        }}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.length === 0 && (
          <div aria-hidden data-mark={mark} className="flex h-full w-full shrink-0 items-center justify-center text-logo text-[64px] text-soft/30 before:content-[attr(data-mark)]" />
        )}
        {images.map((img, i) => {
          const studio = img.url.startsWith("/");
          return (
            <div key={img.url} className="relative h-full w-full shrink-0 snap-start overflow-hidden" aria-label={`${i + 1} of ${images.length}`} role="group">
              <ProductPhoto
                mark={mark}
                src={img.url}
                alt={img.alt ?? name}
                fill
                priority={i === 0}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className={cn(
                  studio
                    ? "-translate-y-[2%] scale-[1.44] object-cover lg:-translate-y-[4.4%] lg:scale-[1.61]"
                    : "object-contain p-[16%] mix-blend-multiply",
                )}
              />
            </div>
          );
        })}
      </div>
      {glow && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(255,227,194,0.55),rgba(244,185,138,0))] mix-blend-screen" />}
      {images.length > 1 && (
        <div aria-hidden className="absolute bottom-6 left-1/2 h-px w-[250px] -translate-x-1/2 bg-ink/25 lg:bottom-[42px]">
          <div
            className="absolute -top-px h-0.5 bg-ink transition-transform duration-300 ease-quiet"
            style={{ width: `${250 / n}px`, transform: `translateX(${active * 100}%)` }}
          />
        </div>
      )}
      {children}
    </div>
  );
}
