import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  tone?: "default" | "light";
  className?: string;
}

export function BrandLogo({
  href,
  size = "md",
  tone = "default",
  className,
}: BrandLogoProps) {
  const textClass =
    size === "sm"
      ? "text-lg font-bold tracking-tight"
      : size === "lg"
        ? "text-2xl font-bold tracking-tight"
        : "text-xl font-bold tracking-tight";

  const wordClass = tone === "light" ? "text-[#F7F8F5]" : "text-[#1E2E25]";
  const accentClass = tone === "light" ? "text-[#9BCBA7]" : "text-[#2B6244]";

  const content = (
    <span
      className={cn(
        "inline-flex items-center font-[family-name:var(--font-heading)]",
        textClass,
        wordClass,
        className,
      )}
    >
      Grow<span className={accentClass}>Friends</span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center rounded-md focus-visible:outline-offset-4">
        {content}
      </Link>
    );
  }
  return content;
}
