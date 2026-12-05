"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconSearch } from "@/components/ui/icons";
import { requestBrand, type BrandRequestState } from "@/lib/actions/contact";
import { cn } from "@/lib/utils";

export type BrandRow = { slug: string; name: string; letter: string; kind: "designer" | "mists" | "own" };

const KIND_LABEL: Record<BrandRow["kind"], string> = { designer: "Designer perfumes", mists: "Body mists", own: "Our own perfumes" };

/** "Find a brand" in the hero (268:1364): jumps to the brand page, or to search when nothing matches. */
export function BrandFinder({ brands }: { brands: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const id = useId();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const t = q.trim().toLowerCase();
        if (!t) return;
        const hit = brands.find((b) => b.name.toLowerCase() === t) ?? brands.find((b) => b.name.toLowerCase().startsWith(t)) ?? brands.find((b) => b.name.toLowerCase().includes(t));
        router.push(hit ? `/brands/${hit.slug}` : `/search?q=${encodeURIComponent(q.trim())}`);
      }}
      className="flex h-12 w-full items-center gap-3 border border-ink bg-canvas px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-caramel lg:h-[52px] lg:w-[420px] lg:shrink-0"
    >
      <IconSearch className="size-4 shrink-0" aria-hidden />
      <label htmlFor={id} className="sr-only">Find a brand</label>
      <input
        id={id}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        list={`${id}-list`}
        placeholder="Find a brand"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-soft"
      />
      <datalist id={`${id}-list`}>{brands.map((b) => <option key={b.slug} value={b.name} />)}</datalist>
    </form>
  );
}

/** Every brand (268:1422 / 269:1414): letter groups with shelf tabs on desktop. */
export function EveryBrand({ brands }: { brands: BrandRow[] }) {
  const [tab, setTab] = useState<"all" | BrandRow["kind"]>("all");
  const count = (k: BrandRow["kind"]) => brands.filter((b) => b.kind === k).length;
  const tabs = ([["all", "All", brands.length], ["designer", "Designer", count("designer")], ["mists", "Body mists", count("mists")], ["own", "Our own", count("own")]] as const).filter(([, , n]) => n > 0);
  const shown = brands.filter((b) => tab === "all" || b.kind === tab);
  const letters = [...new Set(shown.map((b) => b.letter))];

  return (
    <>
      <div className="flex items-end justify-between lg:pb-8">
        <h2 id="every-title" className="text-[22px] leading-[1.05] font-light uppercase lg:text-[36px]">Every brand</h2>
        <div role="tablist" aria-label="Shelf" className="hidden gap-6 lg:flex">
          {tabs.map(([k, label, n]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("pb-1.5 text-[12px] font-medium tracking-[0.04em] uppercase", tab === k ? "border-b-2 border-ink" : "text-soft hover:text-ink")}>
              {label} {n}
            </button>
          ))}
        </div>
      </div>
      {letters.map((l) => (
        <section key={l} id={`letter-${l}`} aria-label={l} className="scroll-mt-24 pt-5 lg:flex lg:border-t lg:border-ink lg:py-6">
          <p aria-hidden className="text-[32px] leading-none font-light lg:w-[200px] lg:shrink-0 lg:text-[56px]">{l}</p>
          <ul className="flex-1">
            {shown.filter((b) => b.letter === l).map((b) => (
              <li key={b.slug}>
                <Link href={`/brands/${b.slug}`} className="group flex items-center gap-6 border-b border-line py-3.5 lg:border-0 lg:py-4">
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[18px] font-light uppercase group-hover:underline lg:text-[24px]">{b.name}</span>
                    <span className="text-[13px] text-soft lg:hidden">{KIND_LABEL[b.kind]}</span>
                  </span>
                  <span className="hidden text-[13px] text-soft lg:block">{KIND_LABEL[b.kind]}</span>
                  <span className="text-[12px] font-medium tracking-[0.04em] uppercase">
                    <span className="hidden underline underline-offset-2 lg:inline">See the brand →</span>
                    <span aria-hidden className="text-[16px] lg:hidden">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** Ask us for a brand (268:1511 / 269:1492). */
export function BrandRequest() {
  const [state, action, pending] = useActionState<BrandRequestState, FormData>(requestBrand, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-3 border border-white/35 p-6 lg:w-[520px] lg:shrink-0">
        <p className="text-[18px] font-light uppercase">Request sent</p>
        <p className="text-[15px] leading-[1.55] text-[#d8d2c8]">
          {state.wanted ? <>We are looking for {state.wanted}. </> : null}We will {state.via === "whatsapp" ? "message you on WhatsApp" : "email you"} with a price before you pay anything.
        </p>
      </div>
    );
  }
  const v = state.values ?? {};
  const fe = state.fieldErrors ?? {};
  const field = "h-12 w-full border bg-transparent px-4 text-[15px] text-on-ink placeholder:text-[#8f897f] lg:h-[52px]";
  return (
    <form action={action} noValidate className="flex flex-col gap-3 lg:w-[520px] lg:shrink-0">
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="br-wanted" className="sr-only text-[12px] font-medium lg:not-sr-only">Brand and perfume</label>
        <input id="br-wanted" name="wanted" defaultValue={v.wanted} required maxLength={200} aria-invalid={!!fe.wanted || undefined} aria-describedby={fe.wanted ? "br-wanted-err" : undefined}
          placeholder="For example, Guerlain Oud Essentiel" className={cn(field, fe.wanted ? "border-[#f0b8b8]" : "border-white/35")} />
        {fe.wanted && <p id="br-wanted-err" className="text-[13px] text-[#f0b8b8]">{fe.wanted}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="br-reach" className="sr-only text-[12px] font-medium lg:not-sr-only">WhatsApp or email</label>
        <input id="br-reach" name="reach" defaultValue={v.reach} required autoComplete="email" aria-invalid={!!fe.reach || undefined} aria-describedby={fe.reach ? "br-reach-err" : undefined}
          placeholder="So we can reply" className={cn(field, fe.reach ? "border-[#f0b8b8]" : "border-white/35")} />
        {fe.reach && <p id="br-reach-err" className="text-[13px] text-[#f0b8b8]">{fe.reach}</p>}
      </div>
      {state.message && <p role="alert" className="text-[13px] text-[#f0b8b8]">{state.message}</p>}
      <button type="submit" disabled={pending} className="flex h-[52px] items-center justify-center bg-canvas text-btn-lg text-ink hover:bg-panel disabled:opacity-60">
        {pending ? "Sending…" : "Send the request"}
      </button>
    </form>
  );
}
