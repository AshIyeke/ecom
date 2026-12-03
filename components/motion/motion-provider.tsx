"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Quiet motion (handoff): Lenis is the only smooth scroll, synced with GSAP
 * ScrollTrigger. Headings with [data-reveal] rise in on scroll with a short
 * stagger. Under prefers-reduced-motion nothing moves and final states show.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      document.documentElement.dataset.motion = "off";
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add("motion-ready");

    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.batch("[data-reveal]", {
        start: "top 88%",
        once: true,
        onEnter: (els) =>
          gsap.fromTo(els, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power2.out", stagger: 0.08 }),
      });
    });

    return () => {
      ctx.revert();
      document.documentElement.classList.remove("motion-ready");
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}

/** Hero enters once on load. */
export function HeroEnter({ children, className }: { children: React.ReactNode; className?: string }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = document.querySelectorAll("[data-hero-part]");
    gsap.fromTo(els, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power2.out", stagger: 0.1, delay: 0.1 });
  }, []);
  return <div className={className}>{children}</div>;
}
