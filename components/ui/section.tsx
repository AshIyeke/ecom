import Link from "next/link";
import { cn } from "@/lib/utils";

export function Section({ children, className, panel = false, id }: { children: React.ReactNode; className?: string; panel?: boolean; id?: string }) {
  return (
    <section id={id} className={cn("px-edge py-section", panel && "bg-panel", className)}>
      {children}
    </section>
  );
}

/** Eyebrow + Light caps heading, optional link on the right. */
export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
  as: As = "h2",
  className,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex items-end justify-between gap-6 lg:mb-12", className)} data-reveal>
      <div>
        {eyebrow && <p className="text-eyebrow mb-3">{eyebrow}</p>}
        <As className="text-h2">{title}</As>
      </div>
      {href && (
        <Link href={href} className="text-btn-sm shrink-0 underline underline-offset-4">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
