"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star } from "lucide-react";
import { LONGEVITY, PROJECTION, SEASONS } from "@/lib/domain/reviews";
import { reviewEligibility, submitReview, type ReviewEligibility, type ReviewState } from "@/lib/actions/reviews";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function ReviewForm({ productId, productName }: { productId: string; productName: string }) {
  const [elig, setElig] = useState<ReviewEligibility | null>(null);
  const [checking, start] = useTransition();
  const [state, action, pending] = useActionState<ReviewState, FormData>(submitReview, { status: "idle" });
  const [stars, setStars] = useState(0);
  const path = usePathname();
  const fe = state.fieldErrors ?? {};

  if (state.status === "ok") {
    return (
      <div role="status" className="mt-8 max-w-xl bg-sage-bg p-6">
        <p className="text-body font-medium text-sage">Thank you.</p>
        <p className="mt-1 text-body">We read every review before it goes up, usually within a day.</p>
      </div>
    );
  }

  if (!elig) {
    return (
      <Button variant="secondary" className="mt-8" disabled={checking} onClick={() => start(async () => setElig(await reviewEligibility(productId)))}>
        {checking ? "One moment…" : "Write a review"}
      </Button>
    );
  }

  if (!elig.signedIn) {
    return (
      <div className="mt-8 max-w-xl border border-line p-6">
        <p className="text-body">Sign in to leave a review. It takes a code to your email, no password.</p>
        <Button asChild size="sm" className="mt-4"><Link href={`/account/sign-in?next=${encodeURIComponent(`${path}#reviews`)}`}>Sign in</Link></Button>
      </div>
    );
  }
  if (elig.alreadyReviewed) {
    return <p className="mt-8 text-body text-soft">You&rsquo;ve reviewed {productName}. Thank you.</p>;
  }

  return (
    <form action={action} className="mt-8 flex max-w-xl flex-col gap-6" noValidate>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="stars" value={stars || ""} />
      <fieldset>
        <legend className="text-body font-medium">Your rating</legend>
        <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={stars === n}
              aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
              onClick={() => setStars(n)}
              className="p-1"
            >
              <Star aria-hidden strokeWidth={1.4} className={cn("size-7", n <= stars ? "fill-ink stroke-ink" : "stroke-soft")} />
            </button>
          ))}
        </div>
        <FieldError>{fe.stars}</FieldError>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="longevity">How long it lasts</Label>
          <Select id="longevity" name="longevity" defaultValue=""><option value="">Skip</option>{LONGEVITY.map((v) => <option key={v} value={v}>{cap(v)}</option>)}</Select>
        </div>
        <div>
          <Label htmlFor="projection">How far it carries</Label>
          <Select id="projection" name="projection" defaultValue=""><option value="">Skip</option>{PROJECTION.map((v) => <option key={v} value={v}>{cap(v)}</option>)}</Select>
        </div>
        <div>
          <Label htmlFor="season">Best worn in</Label>
          <Select id="season" name="season" defaultValue=""><option value="">Skip</option>{SEASONS.map((v) => <option key={v} value={v}>{cap(v)}</option>)}</Select>
        </div>
      </div>
      <div>
        <Label htmlFor="title">Title <span className="text-soft">(optional)</span></Label>
        <Input id="title" name="title" maxLength={80} aria-invalid={!!fe.title || undefined} />
        <FieldError>{fe.title}</FieldError>
      </div>
      <div>
        <Label htmlFor="body">Your review</Label>
        <Textarea id="body" name="body" maxLength={2000} placeholder="Where you wore it, what people said, how it changed over the day." aria-invalid={!!fe.body || undefined} />
        <FieldError>{fe.body}</FieldError>
      </div>
      <div>
        <Label htmlFor="author">Name to show</Label>
        <Input id="author" name="author" defaultValue={elig.defaultName} maxLength={40} aria-invalid={!!fe.author || undefined} aria-describedby="author-hint" />
        <FieldError>{fe.author}</FieldError>
        <FieldHint id="author-hint">{elig.verified ? "We'll mark it Verified buyer." : "We mark reviews from people who bought it here as Verified buyer."}</FieldHint>
      </div>
      {state.status === "error" && state.message && <p role="alert" className="text-body text-berry">{state.message}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send review"}</Button>
    </form>
  );
}
