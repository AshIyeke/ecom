"use client";

import { createContext, useCallback, useContext, useState } from "react";

type Saved = { has: (id: string) => boolean; set: (id: string, on: boolean) => void };
const Ctx = createContext<Saved>({ has: () => false, set: () => {} });

/** Which products the signed-in shopper has saved, so every heart shows the right state. */
export function SavedProvider({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const [saved, setSaved] = useState(() => new Set(ids));
  const has = useCallback((id: string) => saved.has(id), [saved]);
  const set = useCallback((id: string, on: boolean) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  return <Ctx.Provider value={{ has, set }}>{children}</Ctx.Provider>;
}

export const useSaved = () => useContext(Ctx);
