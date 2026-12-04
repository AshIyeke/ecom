"use client";

/** Phone "On this page" select (Figma 239:974): jumps to a section of a legal page. */
export function JumpTo({ toc }: { toc: { id: string; label: string }[] }) {
  return (
    <div className="relative lg:hidden">
      <label htmlFor="jump-to" className="sr-only">Jump to a section</label>
      <select
        id="jump-to"
        defaultValue=""
        onChange={(e) => {
          const el = document.getElementById(e.target.value);
          if (el) {
            el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            history.replaceState(null, "", `#${e.target.value}`);
          }
        }}
        className="h-12 w-full appearance-none border border-ink bg-canvas bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%228%22 height=%226%22 fill=%22%231B1B19%22><path d=%22M0 0h8L4 6z%22/></svg>')] bg-[length:8px_6px] bg-[right_16px_center] bg-no-repeat px-4 pr-10 text-[14px]"
      >
        <option value="" disabled>On this page: {toc[0]?.label}</option>
        {toc.map((t, i) => (
          <option key={t.id} value={t.id}>{String(i + 1).padStart(2, "0")} {t.label}</option>
        ))}
      </select>
    </div>
  );
}
