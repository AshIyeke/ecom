import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * v6/Button (Figma 371-586). Square.
 * Primary: ink fill · Secondary: 1 px ink outline · OnInk: canvas fill on dark grounds.
 * Large 52 px tall, 28 px sides · Small 44 px, 20 px sides.
 * Hover darkens or fills, pressed turns black, focus is the 2 px caramel ring.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap select-none border transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "border-ink bg-ink text-on-ink hover:bg-[#33332f] active:bg-black active:border-black",
        secondary: "border-ink bg-transparent text-ink hover:bg-ink hover:text-on-ink active:bg-black active:text-on-ink",
        onInk: "border-canvas bg-canvas text-ink hover:bg-panel active:bg-black active:text-on-ink active:border-black",
        ghost: "border-transparent bg-transparent text-ink hover:bg-panel",
        link: "border-transparent bg-transparent p-0 h-auto text-ink underline underline-offset-4 decoration-transparent hover:decoration-current normal-case tracking-normal",
      },
      size: {
        lg: "h-[52px] px-7 text-btn-lg",
        sm: "h-11 px-5 text-btn-sm",
        icon: "size-11",
        none: "",
      },
      block: {
        true: "w-full",
      },
    },
    defaultVariants: { variant: "primary", size: "lg" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

function Button({ className, variant, size, block, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
