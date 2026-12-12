import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[104px] w-full rounded-lg border border-[#B8C7BC] bg-white px-3.5 py-2.5 text-base text-[#1B2A21] placeholder:text-[#68786F] transition-colors focus-visible:border-[#23533A] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#23533A]/20 disabled:bg-[#EBEEEC] disabled:opacity-70 sm:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
