import { cn } from "@/lib/utils";

/**
 * Brand/Harvest Stamp (Figma 119:473): paper disc, two caramel-brown rings, origin in Fraunces,
 * batch in Danfo, set at 240 px and scaled. "Use once per screen at most."
 * size = [phone, desktop] in px.
 */
export function HarvestStamp({
  origin,
  batch,
  year,
  size = [136, 240],
  className,
}: {
  origin: string;
  batch: string;
  year: number | null;
  size?: [number, number];
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={`Harvest stamp: ${origin}, batch ${batch}${year ? `, harvest ${year}` : ""}`}
      style={{ "--stamp-s": size[0] / 240, "--stamp-l": size[1] / 240 } as React.CSSProperties}
      className={cn(
        "relative size-[calc(240px*var(--stamp-s))] lg:size-[calc(240px*var(--stamp-l))]",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute top-0 left-0 flex size-60 origin-top-left scale-(--stamp-s) flex-col items-center justify-center gap-0.5 bg-[url(/images/stamp/stamp.svg)] bg-contain text-center leading-normal whitespace-nowrap text-[#8a4024] lg:scale-(--stamp-l)"
      >
        <span className="font-[family-name:var(--font-stamp-sans)] text-[9px] font-medium tracking-[0.18em]">OUD &amp; ORIGIN · LAGOS</span>
        <span className="font-[family-name:var(--font-stamp-serif)] text-[40px] font-light tracking-[-0.02em] [font-variation-settings:'SOFT'_0,'WONK'_1]">{origin}</span>
        <span className="font-[family-name:var(--font-stamp-number)] text-[34px] leading-none">{batch}</span>
        {year && <span className="mt-1 font-[family-name:var(--font-stamp-sans)] text-[9px] font-medium tracking-[0.18em]">HARVEST {year}</span>}
      </div>
    </div>
  );
}
