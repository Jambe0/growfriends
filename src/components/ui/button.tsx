import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23533A] active:translate-y-[1px] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border border-[#183B29] bg-[#23533A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#1B412D] active:bg-[#153424]",
        ink:
          "border border-[#111C15] bg-[#1B2A21] text-[#F4F6F2] hover:bg-[#263B2E] active:bg-[#111C15]",
        warm:
          "border border-[#7E370B] bg-[#9E4710] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] hover:bg-[#82390B] active:bg-[#6B2E08]",
        secondary:
          "border border-[#B8C7BC] bg-[#E6EFE8] text-[#1B412D] hover:border-[#8FA896] hover:bg-[#D8E6DC] active:bg-[#C9DDD0]",
        outline:
          "border border-[#B8C7BC] bg-white text-[#1B2A21] hover:border-[#1B2A21] hover:bg-[#F4F6F2] active:bg-[#E6EFE8]",
        ghost:
          "border border-transparent text-[#1B2A21] hover:bg-[#E6EFE8]/80 active:bg-[#D8E6DC]",
        destructive:
          "border border-[#7A1810] bg-[#A62218] text-white hover:bg-[#8B1C14] active:bg-[#72160F]",
        link: "text-[#23533A] underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-9 rounded-md px-3 text-xs",
        lg: "min-h-12 rounded-lg px-5 text-sm",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...(!asChild ? { type } : {})}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
