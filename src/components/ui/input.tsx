import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-11 w-full rounded-lg border border-[#B8C7BC] bg-white px-3.5 py-2 text-sm text-[#1B2A21] placeholder:text-[#68786F] transition-colors focus-visible:border-[#23533A] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#23533A]/20 disabled:bg-[#EBEEEC] disabled:opacity-70",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
