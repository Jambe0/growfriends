import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";

interface UserAvatarProps {
  name: string | null | undefined;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
};

const sizePixels = {
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
};

export function UserAvatar({ name, src, size = "md", className }: UserAvatarProps) {
  const px = sizePixels[size];
  return (
    <div
      className={cn(
        "relative inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C6D8CB] bg-[#E6F0E8] font-bold text-[#1E4731]",
        sizeClasses[size],
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name ? `Foto profil ${name}` : "Foto profil"}
          width={px}
          height={px}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}
