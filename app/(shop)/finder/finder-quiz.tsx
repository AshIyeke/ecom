"use client";

import { useState, useTransition } from "react";
import { finishFinder } from "@/lib/actions/finder";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Q = { id: string; text: string; options: string[]; multi?: boolean };

/** One question per step; the answers stay in the browser until the last step. */
export function FinderQuiz({ questions }: { questions: Q[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const q = questions[step];
  const last = step === questions.length - 1;
  const value = answers[q.id];
  const picked = (o: string) => (q.multi ? ((value as string[] | undefined) ?? []).includes(o) : value === o);
  const answered = q.multi ? ((value as string[] | undefined)?.length ?? 0) > 0 : !!value;

  const choose = (o: string) => {
    setError(null);
    if (q.multi) {
      const cur = (value as string[] | undefined) ?? [];
      setAnswers({ ...answers, [q.id]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o] });
    } else {
      const next = { ...answers, [q.id]: o };
      setAnswers(next);
      if (!last) setStep(step + 1);
      else finish(next);
    }
  };

  const finish = (a = answers) =>
    start(async () => {
      const res = await finishFinder(a);
      if (res?.error) setError(res.error);
    });

  return (
    <div className="mt-12">
      <div className="flex items-center gap-2" aria-hidden>
        {questions.map((x, i) => (
          <span key={x.id} className={cn("h-0.5 flex-1", i <= step ? "bg-ink" : "bg-line")} />
        ))}
      </div>
      <p className="mt-6 text-meta font-normal text-soft">Question {step + 1} of {questions.length}</p>
      <fieldset className="mt-3" key={q.id}>
        <legend className="text-title">{q.text}</legend>
        {q.multi && <p className="mt-2 text-body text-soft">Choose as many as you like.</p>}
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => (
            <button
              key={o}
              type="button"
              role={q.multi ? "checkbox" : "radio"}
              aria-checked={picked(o)}
              onClick={() => choose(o)}
              disabled={pending}
              className={cn(
                "relative flex h-16 items-center border px-5 text-left text-body transition-colors",
                picked(o) ? "border-ink" : "border-line hover:border-soft",
              )}
            >
              {o}
              {picked(o) && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-ink" />}
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-6 text-body text-berry">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {step > 0 && (
          <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={pending}>Back</Button>
        )}
        {q.multi && (
          <Button onClick={() => (last ? finish() : setStep(step + 1))} disabled={pending}>
            {answered ? (last ? "See my perfume" : "Next") : "Skip"}
          </Button>
        )}
        {pending && <span className="text-body text-soft" role="status">Choosing…</span>}
      </div>
    </div>
  );
}
