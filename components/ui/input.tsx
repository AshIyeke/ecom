import * as React from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full border border-line bg-canvas px-4 text-body text-ink placeholder:text-soft/70 transition-colors hover:border-soft focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-caramel disabled:opacity-50 aria-invalid:border-berry";

function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(fieldBase, "h-12", className)} {...props} />;
}

function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        fieldBase,
        "h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22 fill=%22none%22><path d=%22M1 1.5l5 5 5-5%22 stroke=%22%231B1B19%22 stroke-width=%221.2%22/></svg>')] bg-[length:12px_8px] bg-[right_16px_center] bg-no-repeat pr-10",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("mb-2 block text-meta text-ink", className)} {...props} />;
}

function FieldError({ children, id }: { children?: React.ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-meta text-berry">
      {children}
    </p>
  );
}

function FieldHint({ children, id }: { children?: React.ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 text-meta font-normal text-soft">
      {children}
    </p>
  );
}

function Checkbox({ className, label, ...props }: React.ComponentProps<"input"> & { label: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 text-body", className)}>
      <input
        type="checkbox"
        className="mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none border border-ink bg-canvas checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22><path d=%22M3.5 8.5l3 3 6-7%22 stroke=%22%23FFFEFC%22 stroke-width=%221.6%22/></svg>')] checked:bg-center checked:bg-no-repeat"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}

export { Input, Select, Label, FieldError, FieldHint, Checkbox, fieldBase };
