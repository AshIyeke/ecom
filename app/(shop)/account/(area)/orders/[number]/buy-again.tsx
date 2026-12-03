"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { buyAgain } from "@/lib/actions/account";
import { Button } from "@/components/ui/button";

export function BuyAgain({ number }: { number: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null);
  return (
    <div>
      <Button variant="secondary" size="sm" disabled={pending} onClick={() => start(async () => setResult(await buyAgain(number)))}>
        {pending ? "Adding…" : "Buy again"}
      </Button>
      <p aria-live="polite" className="mt-2 text-meta font-normal text-soft">
        {result &&
          (result.added > 0 ? (
            <>
              Added to your bag{result.skipped ? `; ${result.skipped} no longer in stock` : ""}. <Link href="/bag" className="text-ink underline">View bag</Link>
            </>
          ) : (
            "Those bottles are out of stock just now."
          ))}
      </p>
    </div>
  );
}
