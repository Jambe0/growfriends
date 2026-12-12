import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Gift, MapPin, Repeat2, Tag } from "lucide-react";
import { ItemGallery } from "@/components/items/item-gallery";
import { ItemOwnerActions } from "@/components/items/item-owner-actions";
import { ItemRequestPanel } from "@/components/items/item-request-panel";
import { ReportDialog } from "@/components/shared/report-dialog";
import { ItemStatusBadge, SharingMethodBadge } from "@/components/shared/status-badges";
import { UserAvatar } from "@/components/ui/avatar";
import { getItemById } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import { formatDateID, formatRupiah, ITEM_CONDITION_LABELS } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Detail Barang",
};

export default async function ItemDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user, profile } = await requireAuthenticatedContext(`/items/${id}`);

  const [item, activeReqRes] = await Promise.all([
    getItemById(supabase, id),
    supabase
      .from("item_requests")
      .select("id")
      .eq("item_id", id)
      .eq("requester_id", user.id)
      .in("status", ["PENDING", "APPROVED"])
      .maybeSingle(),
  ]);

  if (!item || (item.is_removed && item.owner_id !== user.id && profile.role !== "ADMIN")) {
    notFound();
  }

  const isOwner = item.owner_id === user.id;
  const existingRequestId = !isOwner ? (activeReqRes.data?.id ?? null) : null;
  const hasBuyout = Boolean(item.allow_buyout && item.sharing_method !== "DONATION");

  const methodDetailLabel =
    item.sharing_method === "BORROWING"
      ? "Batas Pinjam"
      : item.sharing_method === "EXCHANGE"
        ? "Preferensi Tukar"
        : "Biaya";

  const methodDetailValue =
    item.sharing_method === "BORROWING"
      ? item.borrow_max_days
        ? `Maksimal ${item.borrow_max_days} hari`
        : "Disepakati bersama"
      : item.sharing_method === "EXCHANGE"
        ? item.exchange_preference || "Terbuka dengan barang setara"
        : "Gratis (Donasi murni)";

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-2 border-b border-[#D9E2DB] pb-2.5 sm:pb-3">
        <div className="flex min-w-0 items-center gap-2 text-xs text-[#4E6156]">
          <Link
            href="/explore"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 font-semibold text-[#1E2E25] hover:text-[#2B6244]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Katalog
          </Link>
          <span>/</span>
          <span className="truncate">{item.category?.name ?? "Umum"}</span>
        </div>

        {!isOwner ? (
          <ReportDialog targetType="ITEM" targetId={item.id} targetLabel="Barang" />
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-5 lg:col-span-7">
          <ItemGallery images={item.images} title={item.title} />

          <section className="space-y-5 rounded-xl border border-[#D9E2DB] bg-white p-4 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <SharingMethodBadge method={item.sharing_method} />
                <ItemStatusBadge status={item.status} />
              </div>

              <h1 className="text-xl font-bold leading-snug text-[#1E2E25] sm:text-2xl">
                {item.title}
              </h1>

              <p className="text-xs text-[#4E6156]">
                {item.category?.name ?? "Lainnya"} &middot; Dipasang {formatDateID(item.created_at)}
              </p>

              {hasBuyout ? (
                <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-[#EBCDB6] bg-[#FDF4EC] px-3 py-1.5 text-xs text-[#7D360A]">
                  <Tag className="h-3.5 w-3.5 shrink-0 text-[#9A4312]" aria-hidden="true" />
                  <span className="font-semibold">Bisa Tawar Beli</span>
                  {item.buyout_reference_price ? (
                    <span>
                      &middot; Patokan{" "}
                      <strong className="font-bold text-[#1E2E25]">
                        {formatRupiah(item.buyout_reference_price)}
                      </strong>{" "}
                      (nego)
                    </span>
                  ) : (
                    <span>&middot; Ajukan harga penawaranmu</span>
                  )}
                </div>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 rounded-xl border border-[#E6ECE7] bg-[#FAFBF8] p-3.5 sm:gap-x-6 sm:p-4">
              <div className="min-w-0 space-y-0.5">
                <dt className="text-[11px] font-medium text-[#4E6156]">Kondisi</dt>
                <dd className="text-xs font-semibold text-[#1E2E25] sm:text-sm">
                  {ITEM_CONDITION_LABELS[item.condition]}
                </dd>
              </div>

              <div className="min-w-0 space-y-0.5">
                <dt className="flex items-center gap-1 text-[11px] font-medium text-[#4E6156]">
                  <MapPin className="h-3 w-3 shrink-0 text-[#2B6244]" aria-hidden="true" />
                  Titik Serah Terima
                </dt>
                <dd className="text-xs font-semibold text-[#1E2E25] sm:text-sm">
                  {item.location_note || "Disepakati di kampus"}
                </dd>
              </div>

              <div className="min-w-0 space-y-0.5">
                <dt className="text-[11px] font-medium text-[#4E6156]">Kategori</dt>
                <dd className="text-xs font-semibold text-[#1E2E25] sm:text-sm">
                  {item.category?.name ?? "Lainnya"}
                </dd>
              </div>

              <div className="min-w-0 space-y-0.5">
                <dt className="flex items-center gap-1 text-[11px] font-medium text-[#4E6156]">
                  {item.sharing_method === "BORROWING" ? (
                    <CalendarClock className="h-3 w-3 shrink-0 text-[#2B6244]" aria-hidden="true" />
                  ) : item.sharing_method === "EXCHANGE" ? (
                    <Repeat2 className="h-3 w-3 shrink-0 text-[#9A4312]" aria-hidden="true" />
                  ) : (
                    <Gift className="h-3 w-3 shrink-0 text-[#2B6244]" aria-hidden="true" />
                  )}
                  {methodDetailLabel}
                </dt>
                <dd className="text-xs font-semibold text-[#1E2E25] sm:text-sm">
                  {methodDetailValue}
                </dd>
              </div>
            </dl>

            <div className="border-t border-[#E6ECE7] pt-4">
              <h2 className="text-sm font-bold text-[#1E2E25]">Deskripsi</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#2D3D34]">
                {item.description}
              </p>
            </div>
          </section>
        </div>

        <div className="space-y-4 sm:space-y-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="rounded-xl border border-[#D9E2DB] bg-white p-4 sm:p-5">
            <p className="text-[11px] font-semibold text-[#4E6156]">Pemilik Barang</p>
            <div className="mt-2.5 flex items-center gap-3">
              <UserAvatar name={item.owner?.full_name} src={item.owner?.avatar_url} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#1E2E25] sm:text-base">
                  {item.owner?.full_name ?? "Mahasiswa"}
                </p>
                <p className="truncate text-xs text-[#4E6156]">
                  {item.owner?.faculty ?? "Fakultas"} &middot;{" "}
                  {item.owner?.study_program ?? "Program Studi"}
                </p>
              </div>
            </div>
            {item.owner?.bio ? (
              <p className="mt-3 border-t border-[#E6ECE7] pt-2.5 text-xs leading-relaxed text-[#4E6156]">
                {item.owner.bio}
              </p>
            ) : null}
          </div>

          {isOwner ? (
            <ItemOwnerActions
              itemId={item.id}
              itemTitle={item.title}
              status={item.status}
            />
          ) : (
            <ItemRequestPanel
              item={item}
              existingRequestId={existingRequestId}
              isSuspended={profile.is_suspended}
            />
          )}
        </div>
      </div>
    </div>
  );
}
