import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ItemGallery } from "@/components/items/item-gallery";
import { ItemOwnerActions } from "@/components/items/item-owner-actions";
import { ItemRequestPanel } from "@/components/items/item-request-panel";
import { ReportDialog } from "@/components/shared/report-dialog";
import {
  ItemConditionBadge,
  ItemStatusBadge,
  SharingMethodBadge,
} from "@/components/shared/status-badges";
import { UserAvatar } from "@/components/ui/avatar";
import { getItemById } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import {
  formatDateID,
  formatRupiah,
  ITEM_CONDITION_LABELS,
  SHARING_METHOD_DESCRIPTIONS,
  SHARING_METHOD_LABELS,
} from "@/lib/utils/format";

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E2DB] pb-2.5 sm:pb-3.5">
        <div className="flex min-w-0 items-center gap-2 text-xs text-[#4E6156]">
          <Link
            href="/explore"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-[#1E2E25] hover:text-[#2B6244]"
          >
            <ArrowLeft className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            Katalog
          </Link>
          <span>/</span>
          <span className="truncate">{item.category?.name ?? "Umum"}</span>
        </div>

        {!isOwner ? (
          <ReportDialog
            targetType="ITEM"
            targetId={item.id}
            targetLabel="Barang"
          />
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-7">
          <ItemGallery images={item.images} title={item.title} />

          <div className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
            <div className="border-b border-[#E6ECE7] p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <SharingMethodBadge method={item.sharing_method} />
                <ItemStatusBadge status={item.status} />
                <ItemConditionBadge condition={item.condition} />
              </div>

              <h1 className="mt-3 text-2xl font-bold text-[#1E2E25]">{item.title}</h1>
              <p className="mt-1 text-xs text-[#4E6156]">
                Dipasang pada {formatDateID(item.created_at)}
              </p>
            </div>

            <dl className="grid grid-cols-1 divide-y divide-[#E6ECE7] border-b border-[#E6ECE7] bg-[#FAFBF8] text-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="p-4">
                <dt className="font-medium text-[#4E6156]">Kategori & Kondisi</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E2E25]">
                  {item.category?.name ?? "Lainnya"} &middot; {ITEM_CONDITION_LABELS[item.condition]}
                </dd>
              </div>
              <div className="p-4">
                <dt className="font-medium text-[#4E6156]">Titik Serah Terima</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E2E25]">
                  {item.location_note || "Disepakati di area kampus"}
                </dd>
              </div>
            </dl>

            {item.sharing_method === "BORROWING" ||
            (item.sharing_method === "EXCHANGE" && item.exchange_preference) ? (
              <div className="border-b border-[#E6ECE7] bg-[#EEF5EF] px-5 py-3 text-xs font-medium text-[#1E4731]">
                {item.sharing_method === "BORROWING"
                  ? item.borrow_max_days
                    ? `Batas pinjam: maksimal ${item.borrow_max_days} hari.`
                    : "Durasi pinjam disepakati bersama saat pengajuan."
                  : `Preferensi tukar: ${item.exchange_preference}`}
              </div>
            ) : null}

            {item.allow_buyout && item.sharing_method !== "DONATION" ? (
              <div className="border-b border-[#E6ECE7] bg-[#FDF4EC] px-5 py-3 text-xs font-medium text-[#7D360A]">
                Opsi Tawar Beli aktif
                {item.buyout_reference_price
                  ? ` · Harga patokan pemilik: ${formatRupiah(item.buyout_reference_price)} (bisa dinegosiasikan).`
                  : " · Ajukan harga penawaranmu langsung ke pemilik."}
              </div>
            ) : null}

            <div className="p-4 sm:p-6">
              <h2 className="text-sm font-bold text-[#1E2E25]">Deskripsi</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#2D3D34]">
                {item.description}
              </p>
              <p className="mt-5 border-t border-[#E6ECE7] pt-3.5 text-xs text-[#4E6156]">
                {SHARING_METHOD_LABELS[item.sharing_method]}:{" "}
                {SHARING_METHOD_DESCRIPTIONS[item.sharing_method]}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="rounded-xl border border-[#D9E2DB] bg-white p-5">
            <p className="text-xs font-semibold text-[#4E6156]">Pemilik Barang</p>
            <div className="mt-3 flex items-center gap-3">
              <UserAvatar name={item.owner?.full_name} src={item.owner?.avatar_url} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-[#1E2E25]">
                  {item.owner?.full_name ?? "Mahasiswa"}
                </p>
                <p className="truncate text-xs text-[#4E6156]">
                  {item.owner?.faculty ?? "Fakultas"}
                </p>
                <p className="truncate text-xs font-medium text-[#2B6244]">
                  {item.owner?.study_program ?? "Program Studi"}
                </p>
              </div>
            </div>
            {item.owner?.bio ? (
              <p className="mt-3 border-t border-[#E6ECE7] pt-3 text-xs leading-relaxed text-[#4E6156]">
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
