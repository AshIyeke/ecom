"use client";

import { useEffect, useState } from "react";

/** "21:48 left" (or just "21:48" with `bare`), ticking every second. */
export function Countdown({ until, bare = false }: { until: string; bare?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);
  if (now === null) return <span className="tabular">{bare ? "--:--" : "…"}</span>;
  const left = Math.max(0, Date.parse(until) - now);
  if (left === 0) return <span className="text-berry">{bare ? "0:00" : "time is up"}</span>;
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return (
    <span className="tabular" role="timer" aria-live="off">
      {m}:{String(s).padStart(2, "0")}
      {bare ? "" : " left"}
    </span>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }}
      className="h-9 shrink-0 border border-ink px-3.5 text-[12px] font-medium hover:bg-ink hover:text-on-ink"
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
