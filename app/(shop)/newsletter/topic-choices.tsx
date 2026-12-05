"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveNewsletterTopics, type TopicsState } from "@/lib/actions/newsletter";
import { BTN_SOLID } from "@/components/content/questions";
import { cn } from "@/lib/utils";

type Topic = { id: string; label: string; text: string };

/** "Your choices" panel (Figma 603:5520): a switch per topic, Save choices, and unsubscribe from everything. */
export function TopicChoices({ token, topics, on }: { token: string; topics: Topic[]; on: string[] }) {
  const [state, action, pending] = useActionState<TopicsState, FormData>(saveNewsletterTopics, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-5 bg-panel p-6 lg:p-12">
      <input type="hidden" name="token" value={token} />
      <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.05em] uppercase">
        <span aria-hidden className="flex size-7 items-center justify-center bg-ink text-[14px] text-on-ink">✓</span>
        Subscribed
      </p>
      <h3 className="text-[22px] leading-[1.2] font-light uppercase lg:text-[28px]">Here is what you will hear about</h3>
      <p className="text-[15px] leading-[1.5] text-soft">About one email a month. Turn off anything you don&rsquo;t want; emails about your orders always come.</p>
      <fieldset className="flex flex-col">
        <legend className="sr-only">Topics</legend>
        {topics.map((t) => (
          <label key={t.id} className="flex cursor-pointer items-start justify-between gap-6 border-b border-line py-4 lg:items-center">
            <span className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-6">
              <span className="text-[13px] font-medium tracking-[0.03em] uppercase lg:w-48 lg:shrink-0">{t.label}</span>
              <span className="text-[14px] leading-[1.5] text-soft">{t.text}</span>
            </span>
            <input type="checkbox" name="topic" value={t.id} defaultChecked={on.includes(t.id)} className="peer sr-only" />
            <span
              aria-hidden
              className={cn(
                "relative h-6 w-11 shrink-0 border border-ink bg-canvas transition-colors motion-reduce:transition-none",
                "after:absolute after:top-[3px] after:left-[3px] after:size-4 after:bg-ink after:transition-transform after:content-[''] motion-reduce:after:transition-none",
                "peer-checked:bg-ink peer-checked:after:translate-x-5 peer-checked:after:bg-canvas",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramel",
              )}
            />
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-6">
        <button type="submit" disabled={pending} className={cn(BTN_SOLID, "disabled:opacity-60")}>{pending ? "Saving…" : "Save choices"}</button>
        <Link href={`/newsletter/unsubscribe?token=${token}`} className="text-link">Unsubscribe from everything</Link>
      </div>
      <p role="status" className={cn("min-h-5 text-[14px]", state.status === "error" ? "text-berry" : "text-soft")}>
        {state.status === "saved" ? "Saved. We'll only send what you left on." : state.message ?? ""}
      </p>
    </form>
  );
}
