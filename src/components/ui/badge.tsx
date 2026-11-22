import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-[#B4CEBC] bg-[#E6EFE8] text-[#1B412D]",
        donation: "border-[#B4CEBC] bg-[#E6EFE8] text-[#1B412D]",
        borrowing: "border-[#BDD0E8] bg-[#ECF3FB] text-[#1A436B]",
        exchange: "border-[#E7C8B0] bg-[#FDF3EB] text-[#7D360A]",
        neutral: "border-[#D4DDD6] bg-[#EFF3F0] text-[#3B4C42]",
        warning: "border-[#E7C8B0] bg-[#FDF3EB] text-[#7D360A]",
        destructive: "border-[#F1C1BC] bg-[#FEF2F1] text-[#961D14]",
        outline: "border-[#B8C7BC] bg-white text-[#1B2A21]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
