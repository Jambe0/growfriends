import * as React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "success" | "error" | "warning";
  title?: string;
}

const variantStyles = {
  info: "border-[#B8D0BF] bg-[#E6F0E8] text-[#1E4731]",
  success: "border-[#B4CEBC] bg-[#E6F0E8] text-[#1E4731]",
  warning: "border-[#EBCDB6] bg-[#FDF4EC] text-[#7D360A]",
  error: "border-[#F1C1BC] bg-[#FEF2F1] text-[#961D14]",
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
  ...props
}: AlertProps) {
  const Icon =
    variant === "success" ? CheckCircle2 : variant === "error" || variant === "warning" ? AlertCircle : Info;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed",
        variantStyles[variant],
        className,
      )}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
