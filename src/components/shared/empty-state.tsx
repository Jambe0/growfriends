import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-[#B8C7BC] bg-[#F9FAF8] p-6 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4DDD6] bg-white text-[#23533A]">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#1B2A21]">{title}</h3>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-[#4A5D52]">
            {description}
          </p>
        </div>
      </div>
      {actionLabel && actionHref ? (
        <Button asChild size="sm" className="shrink-0">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      ) : actionLabel && onAction ? (
        <Button onClick={onAction} size="sm" className="shrink-0">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
