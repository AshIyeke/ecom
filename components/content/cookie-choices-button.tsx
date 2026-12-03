"use client";

import { Button } from "@/components/ui/button";

/** Reopens the cookie banner (it listens for `oo:cookies`). */
export function CookieChoicesButton() {
  return <Button variant="secondary" size="sm" onClick={() => window.dispatchEvent(new Event("oo:cookies"))}>Change cookie choices</Button>;
}
