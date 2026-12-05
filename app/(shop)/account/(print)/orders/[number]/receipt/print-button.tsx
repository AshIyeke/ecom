"use client";

import { Button } from "@/components/ui/button";

export function PrintButton({ className }: { className?: string }) {
  return (
    <Button variant="secondary" size="sm" className={className} onClick={() => window.print()}>
      Print or save as PDF
    </Button>
  );
}
