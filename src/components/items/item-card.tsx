import Link from "next/link";
import { MapPin, Package } from "lucide-react";
import {
  ItemConditionBadge,
  ItemStatusBadge,
  SharingMethodBadge,
} from "@/components/shared/status-badges";
import { UserAvatar } from "@/components/ui/avatar";
import { formatRelativeTimeID } from "@/lib/utils/format";
import type { ItemWithDetails } from "@/types/database";

export function ItemCard({ item }: { item: ItemWithDetails }) {
  const coverImage = item.images[0];

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#D9E2DB] bg-white transition-colors hover:border-[#2B6244]">
      <div className="flex items-center justify-between gap-2 border-b border-[#E6ECE7] bg-[#FAFBF8] px-3.5 py-2 text-xs text-[#4E6156]">
        <span className="truncate font-medium text-[#2B6244]">
          {item.category?.name ?? "Umum"}
        </span>
        <span className="shrink-0">{formatRelativeTimeID(item.created_at)}</span>
      </div>

      <Link
        href={`/items/${item.id}`}
        className="relative block aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#ECF1EC]"
      >
        {coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImage.public_url}
            alt={item.title}
            width={640}
            height={480}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#4E6156]">
            <Package className="h-7 w-7 text-[#6B9C78]" aria-hidden="true" />
            <span className="text-xs font-medium">Belum ada foto</span>
          </div>
        )}
        {item.status !== "AVAILABLE" ? (
          <div className="absolute top-2.5 right-2.5">
            <ItemStatusBadge status={item.status} />
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <SharingMethodBadge method={item.sharing_method} />
          <ItemConditionBadge condition={item.condition} />
        </div>

        <Link
          href={`/items/${item.id}`}
          className="mt-2.5 line-clamp-2 text-base font-bold leading-snug text-[#1E2E25] group-hover:text-[#2B6244]"
        >
          {item.title}
        </Link>

        {item.location_note ? (
          <p className="mt-2 inline-flex max-w-full items-center gap-1 truncate text-xs text-[#4E6156]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2B6244]" aria-hidden="true" />
            <span className="truncate">{item.location_note}</span>
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-2 border-t border-[#E6ECE7] pt-3">
          <UserAvatar name={item.owner?.full_name} src={item.owner?.avatar_url} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#1E2E25]">
              {item.owner?.full_name ?? "Mahasiswa"}
            </p>
            <p className="truncate text-[11px] text-[#4E6156]">
              {item.owner?.faculty ?? "Kampus"}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
