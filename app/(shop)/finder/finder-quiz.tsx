"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { finishFinder } from "@/lib/actions/finder";
import { FAMILY_NOTES, FAMILY_PHOTOS } from "@/lib/family-photos";
import attar from "@/public/images/about/attar.jpg";
import { cn } from "@/lib/utils";

type Q = { id: string; text: string; options: string[]; multi?: boolean; max?: number };
type Family = { id: string; name: string; gem: string };

const EYEBROW = "text-[11px] font-medium tracking-[0.05em] uppercase";
const BTN = "flex h-[52px] items-center justify-center bg-ink px-7 text-btn-lg text-on-ink hover:bg-[#33332f] disabled:opacity-60";
const LINK = "text-[12px] font-medium tracking-[0.04em] uppercase underline underline-offset-2";

/** Per-question eyebrow and helper line (Figma 253:1167); the question text itself comes from settings. */
const EXTRA: Record<string, { eyebrow: string; hint?: string; gift?: string }> = {
  families: { eyebrow: "Your scent", hint: "Not sure? Skip this one and we will show you a mix.", gift: "Which smells do they like?" },
  when: { eyebrow: "Your day", gift: "When will they wear it?" },
  strength: { eyebrow: "Strength", hint: "How far the scent reaches from the skin." },
  budget: { eyebrow: "Budget", hint: "For a full bottle. Samples cost much less." },
};

/**
 * Fragrance Finder (Figma intro 253:1082 / 255:1115, question 253:1137 / 255:1146).
 * The first question ("Who is it for?") sits on the intro; the rest are one per screen with a
 * segmented progress bar, Back and Skip. Answers stay in the browser until the last step.
 */
export function FinderQuiz({ questions, families }: { questions: Q[]; families: Family[] }) {
  const [who, ...rest] = questions;
  const [step, setStep] = useState(-1); // -1 = intro, otherwise an index into `rest`
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({ [who.id]: who.options[0] });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const gift = answers[who.id] === who.options[1];

  const finish = (a: Record<string, string | string[]>) =>
    start(async () => {
      const res = await finishFinder(a);
      if (res?.error) setError(res.error);
    });
  const next = (a = answers) => {
    setError(null);
    if (step === rest.length - 1) finish(a);
    else {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
    }
  };

  if (step === -1) {
    return (
      <div className="flex flex-col lg:min-h-[780px] lg:flex-row">
        <div className="relative aspect-[390/300] lg:aspect-auto lg:w-1/2">
          <Image src={attar} alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[35%_50%]" />
        </div>
        <div className="flex flex-col justify-center gap-5 bg-peach px-4 pt-9 pb-12 lg:w-1/2 lg:gap-6 lg:pr-24 lg:pl-20">
          <p className={EYEBROW}>Fragrance Finder</p>
          <h1 className="text-[34px] leading-[1.05] font-light uppercase lg:text-[56px]">Find your perfume in {numberWord(questions.length)} questions</h1>
          <p className="text-[16px] leading-[1.55] lg:text-[17px]">
            It takes about a minute. You get one perfume to start with, two more to compare, and a sample set of all three so you can try them on skin first.
          </p>
          <fieldset className="flex flex-col gap-3 pt-1 lg:pt-3">
            <legend className={cn(EYEBROW, "mb-3")}>{who.text}</legend>
            <div className="flex flex-col gap-3 sm:flex-row">
              {who.options.map((o, i) => (
                <RadioCard
                  key={o}
                  name={who.id}
                  label={i === 1 ? "As a gift" : o}
                  text={i === 0 ? "Answers about what you like" : "Answers about the person you are buying for"}
                  checked={answers[who.id] === o}
                  onChange={() => setAnswers({ ...answers, [who.id]: o })}
                />
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-6 pt-2 sm:flex-row sm:items-center sm:gap-7">
            <button type="button" onClick={() => next()} className={cn(BTN, "w-full sm:w-auto")}>Start the finder</button>
            <Link href="/shop" className={cn(LINK, "self-start sm:self-auto")}>Or browse all perfumes</Link>
          </div>
          <dl className="mt-2 hidden grid-cols-4 border-t border-ink pt-6 lg:grid">
            {[[questions.length, "questions"], [1, "top match"], [2, "to compare"], [3, "samples to try"]].map(([n, t]) => (
              <div key={t} className="flex flex-col-reverse gap-1">
                <dt className="text-[11px] font-medium tracking-[0.04em] uppercase">{t}</dt>
                <dd className="text-[32px] font-light">{n}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    );
  }

  const q = rest[step];
  const extra = EXTRA[q.id];
  const value = answers[q.id];
  const list = Array.isArray(value) ? value : [];
  const max = q.max ?? 2;
  const isFamilies = q.id === "families";
  const number = step + 2;
  const choose = (o: string) => {
    if (q.multi) {
      const cur = list.includes(o) ? list.filter((x) => x !== o) : list.length >= max ? [...list.slice(1), o] : [...list, o];
      setAnswers({ ...answers, [q.id]: cur });
    } else setAnswers({ ...answers, [q.id]: o });
  };
  const skip = () => {
    const a = { ...answers };
    delete a[q.id];
    setAnswers(a);
    next(a);
  };

  return (
    <div className="pb-28 lg:pb-24">
      {/* Progress (253:1155) */}
      <div className="flex flex-col gap-3 px-4 pt-5 lg:gap-4 lg:px-12 lg:pt-7">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setStep(step - 1)} disabled={pending} className={LINK}>← Back</button>
          <p className={EYEBROW} aria-live="polite">
            <span className="lg:hidden">{number} of {questions.length}</span>
            <span className="hidden lg:inline">Question {number} of {questions.length} · {gift ? "As a gift" : who.options[0]}</span>
          </p>
          <button type="button" onClick={skip} disabled={pending} className={cn(LINK, "text-soft")}>
            <span className="lg:hidden">Skip</span>
            <span className="hidden lg:inline">Skip this question</span>
          </button>
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {questions.map((x, i) => (
            <span key={x.id} className={cn("h-[3px] flex-1", i < number ? "bg-ink" : "bg-line")} />
          ))}
        </div>
      </div>

      <div key={q.id} role="group" aria-labelledby={`q-${q.id}`} className="px-4 pt-9 lg:px-12 lg:pt-18">
        <h1 id={`q-${q.id}`} className="flex w-full flex-col gap-3 lg:items-center lg:gap-4">
          {extra && <span className={cn(EYEBROW, "text-caramel")}>{extra.eyebrow}</span>}
          <span className="text-[28px] leading-[1.05] font-light uppercase lg:text-center lg:text-[48px]">{gift && extra?.gift ? extra.gift : q.text}</span>
        </h1>
        {(q.multi || extra?.hint) && (
          <p className="mt-3 text-[15px] text-soft lg:mt-4 lg:text-center lg:text-[17px]">
            {q.multi && <>Pick up to {numberWord(max)}. </>}
            <span className={cn(q.multi && "hidden lg:inline")}>{extra?.hint}</span>
          </p>
        )}

        {isFamilies ? (
          <div className="grid grid-cols-2 gap-2.5 pt-5 lg:grid-cols-5 lg:gap-4 lg:pt-10">
            {q.options.map((o) => {
              const f = families.find((x) => x.name === o);
              const on = list.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => choose(o)}
                  className={cn("group flex flex-col bg-canvas text-left", on ? "border-2 border-ink" : "border border-line hover:border-soft")}
                >
                  <span className="relative block aspect-[164/140] w-full overflow-hidden lg:aspect-auto lg:h-[300px]">
                    {f && FAMILY_PHOTOS[f.id] && <Image src={FAMILY_PHOTOS[f.id]} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />}
                  </span>
                  <span className="flex flex-col gap-1.5 px-3 pt-3.5 pb-4 lg:px-4 lg:pt-4 lg:pb-[18px]">
                    <span className="flex items-center gap-2.5">
                      <span aria-hidden className="size-2 shrink-0 rotate-45" style={{ background: f?.gem }} />
                      <span className="flex-1 text-[12px] font-medium tracking-[0.03em] uppercase lg:text-[14px]">{o}</span>
                      <Check on={on} />
                    </span>
                    {f && FAMILY_NOTES[f.id] && <span className="hidden text-[13px] text-soft lg:block">{FAMILY_NOTES[f.id]}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto grid gap-3 pt-5 sm:grid-cols-2 lg:max-w-[760px] lg:pt-10">
            {q.options.map((o) => (
              <RadioCard key={o} name={q.id} label={o} checked={value === o} onChange={() => choose(o)} disabled={pending} />
            ))}
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-6 px-4 text-[15px] text-berry lg:text-center">{error}</p>}
      {pending && <p role="status" className="mt-6 px-4 text-[15px] text-soft lg:text-center">Choosing your perfume…</p>}

      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 border-t border-line bg-canvas px-4 pt-4 pb-5 lg:static lg:mt-10 lg:flex-row lg:items-center lg:justify-center lg:gap-6 lg:border-0 lg:p-0">
          {q.multi && <p className="text-[13px] text-soft" aria-live="polite">{list.length} of {max} chosen</p>}
          <button type="button" onClick={() => next()} disabled={pending || (!q.multi && !value)} className={cn(BTN, "w-full lg:w-auto")}>
            {step === rest.length - 1 ? "See my perfume" : "Next question"}
          </button>
      </div>
    </div>
  );
}

function RadioCard({ name, label, text, checked, onChange, disabled }: { name: string; label: string; text?: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <label className={cn("flex flex-1 cursor-pointer items-start gap-3.5 bg-canvas px-5 py-[18px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-caramel", checked ? "border-2 border-ink" : "border border-ink")}>
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="peer sr-only" />
      <span aria-hidden className="mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full border border-ink">
        {checked && <span className="size-2.5 rounded-full bg-ink" />}
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-[15px] font-medium">{label}</span>
        {text && <span className="text-[13px] leading-[1.4] text-soft">{text}</span>}
      </span>
    </label>
  );
}

function Check({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center border border-ink", on ? "bg-ink text-on-ink" : "bg-canvas")}>
      {on && (
        <svg width="12" height="10" viewBox="0 0 12 10" fill="none"><path d="M1 5l3.5 3.5L11 1" stroke="currentColor" strokeWidth="1.6" /></svg>
      )}
    </span>
  );
}

function numberWord(n: number) {
  return ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
}
