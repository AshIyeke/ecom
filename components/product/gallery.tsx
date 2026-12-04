"use client";

import { useState } from "react";
import { ProductPhoto } from "@/components/product/product-photo";
import { cn } from "@/lib/utils";

type Img = { url: string; alt: string | null; credit: string | null };

export function Gallery({ images, name, placeholder }: { images: Img[]; name: string; placeholder: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];
  return (
    <div className="flex flex-col gap-2 lg:sticky lg:top-24">
      <div className="relative aspect-square overflow-hidden bg-panel">
        {current ? (
          <ProductPhoto
            key={current.url}
            src={current.url}
            alt={current.alt ?? name}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain p-10 lg:p-16"
          />
        ) : (
          <div aria-hidden data-mark={placeholder} className="flex h-full items-center justify-center text-logo text-[64px] text-soft/30 before:content-[attr(data-mark)]" />
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2" role="tablist" aria-label="Photos">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Photo ${i + 1}`}
              onClick={() => setActive(i)}
              className={cn("relative size-20 border bg-panel", i === active ? "border-ink" : "border-transparent")}
            >
              <ProductPhoto src={img.url} alt="" fill sizes="80px" className="object-contain p-2" />
            </button>
          ))}
        </div>
      )}
      {current?.credit && <p className="text-meta font-normal text-soft">Photo: {current.credit}</p>}
    </div>
  );
}
