import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type SelectFieldProps = React.SelectHTMLAttributes<HTMLSelectElement>;

const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "flex min-h-9 w-full rounded-lg border border-[#B8C7BC] bg-white px-2.5 py-1.5 text-base text-[#1B2A21] transition-colors focus-visible:border-[#23533A] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#23533A]/20 disabled:bg-[#EBEEEC] disabled:opacity-70 sm:min-h-10 sm:px-3 sm:py-2 sm:text-sm",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
SelectField.displayName = "SelectField";

export { SelectField };
