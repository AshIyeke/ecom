"use client";

import Image from "next/image";
import Link from "next/link";

/** 500 (Figma 244:992 / 244:1066): panel split with Try again, Message us and the home link, amber resin photo. */
export default function Error({ reset, error }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="flex flex-col-reverse lg:min-h-150 lg:flex-row">
      <div className="flex flex-col justify-center gap-5 bg-panel px-4 py-10 lg:w-1/2 lg:gap-6 lg:py-18 lg:pr-18 lg:pl-12">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase">Error 500</p>
        <h1 className="text-[36px] leading-[1.05] font-light uppercase lg:text-[60px]">Something went wrong on our side</h1>
        <p className="text-[15px] leading-[1.5] lg:text-[17px]">
          It is not you. Your bag is safe, so try again in a moment. If it keeps happening, message us and we will help you finish your order
          {error.digest ? <> (quote <b className="font-medium">{error.digest}</b>)</> : null}.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <button type="button" onClick={reset} className="flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f]">Try again</button>
          <Link href="/contact" className="flex h-[52px] items-center justify-center border border-ink px-7 text-btn-lg hover:bg-ink hover:text-on-ink">Message us</Link>
        </div>
        <Link href="/" className="self-start text-[13px] font-medium tracking-[0.03em] uppercase underline underline-offset-2">Go to the home page</Link>
      </div>
      <div className="relative aspect-[4/3] lg:aspect-auto lg:w-1/2">
        <Image src="/images/about/amber-resin.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </section>
  );
}
