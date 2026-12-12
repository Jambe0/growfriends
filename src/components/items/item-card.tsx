import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import { ItemStatusBadge, SharingMethodBadge } from "@/components/shared/status-badges";
import { UserAvatar } from "@/components/ui/avatar";
import { formatRelativeTimeID, formatRupiah } from "@/lib/utils/format";
import type { ItemWithDetails } from "@/types/database";

export function ItemCard({
  item,
  priority = false,
}: {
  item: ItemWithDetails;
  priority?: boolean;
}) {
  const coverImage = item.images[0];

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#D9E2DB] bg-white transition-colors hover:border-[#2B6244]">
      <Link
        href={`/items/${item.id}`}
        className="relative block aspect-square w-full shrink-0 overflow-hidden bg-[#ECF1EC] sm:aspect-[4/3]"
      >
        {coverImage ? (
          <Image
            src={coverImage.public_url}
            alt={item.title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#4E6156] sm:gap-1.5">
            <Package className="h-6 w-6 text-[#6B9C78] sm:h-7 sm:w-7" aria-hidden="true" />
            <span className="text-[11px] font-medium sm:text-xs">Belum ada foto</span>
          </div>
        )}
        {item.status !== "AVAILABLE" ? (
          <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5">
            <ItemStatusBadge status={item.status} />
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-2.5 sm:p-4">
        <div className="flex items-center justify-between gap-1.5 text-[11px] text-[#4E6156] sm:justify-start sm:gap-2 sm:text-xs">
          <SharingMethodBadge method={item.sharing_method} />
          <span className="hidden truncate sm:inline">{item.category?.name ?? "Umum"}</span>
          <span className="truncate text-[10px] sm:hidden">
            {formatRelativeTimeID(item.created_at)}
          </span>
        </div>

        <Link
          href={`/items/${item.id}`}
          className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-[#1E2E25] group-hover:text-[#2B6244] sm:mt-2.5 sm:text-[15px]"
        >
          {item.title}
        </Link>

        {item.allow_buyout && item.sharing_method !== "DONATION" ? (
          <p className="mt-1 truncate text-[11px] font-semibold text-[#9A4312] sm:mt-1.5 sm:text-xs">
            {item.buyout_reference_price ? (
              <>
                <span className="sm:hidden">
                  Tawar &middot; {formatRupiah(item.buyout_reference_price)}
                </span>
                <span className="hidden sm:inline">
                  Tawar beli &middot; patokan {formatRupiah(item.buyout_reference_price)}
                </span>
              </>
            ) : (
              <>
                <span className="sm:hidden">Bisa tawar beli</span>
                <span className="hidden sm:inline">Terbuka untuk tawar beli</span>
              </>
            )}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 sm:pt-4">
          <div className="flex min-w-0 items-center gap-2">
            <UserAvatar
              name={item.owner?.full_name}
              src={item.owner?.avatar_url}
              size="sm"
              className="hidden sm:inline-flex"
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-[#1E2E25] sm:text-xs">
                {item.owner?.full_name ?? "Mahasiswa"}
              </p>
              <p className="truncate text-[10px] text-[#4E6156] sm:text-[11px]">
                {item.location_note || item.owner?.faculty || "Kampus"}
              </p>
            </div>
          </div>
          <span className="hidden shrink-0 text-[11px] text-[#4E6156] sm:inline">
            {formatRelativeTimeID(item.created_at)}
          </span>
        </div>
      </div>
    </article>
  );
}
