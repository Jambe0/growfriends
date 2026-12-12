"use client";

import Link from "next/link";
import { Activity, ArrowDownLeft, ArrowUpRight, Package, Tag } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { RequestStatusBadge, SharingMethodBadge } from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateID, formatRupiah } from "@/lib/utils/format";
import type { ItemRequestWithDetails } from "@/types/database";

interface ActivityListProps {
  requests: ItemRequestWithDetails[];
  currentUserId: string;
}

function RequestRow({
  req,
  currentUserId,
}: {
  req: ItemRequestWithDetails;
  currentUserId: string;
}) {
  const isIncoming = req.owner_id === currentUserId;
  const counterparty = isIncoming ? req.requester : req.owner;
  const cover = req.item.images?.[0];

  return (
    <article className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#F8FAF6] sm:flex-row sm:items-center sm:px-5">
      <div className="flex items-start gap-3.5">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#D4DDD6] bg-[#E9EFEA]">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover.public_url}
              alt={req.item.title}
              width={56}
              height={56}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#6B9C78]">
              <Package className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#D9E2DB] bg-[#F7F8F5] px-2 py-0.5 text-[11px] font-semibold text-[#1E2E25]">
              {isIncoming ? (
                <>
                  <ArrowDownLeft className="h-3 w-3 text-[#2B6244]" aria-hidden="true" />
                  Masuk
                </>
              ) : (
                <>
                  <ArrowUpRight className="h-3 w-3 text-[#1A436B]" aria-hidden="true" />
                  Keluar
                </>
              )}
            </span>
            {req.request_type === "BUYOUT" ? (
              <Badge variant="warning">
                <Tag className="h-3 w-3" aria-hidden="true" />
                Tawar Beli · {formatRupiah(req.agreed_price ?? req.current_offer_price)}
              </Badge>
            ) : (
              <SharingMethodBadge method={req.sharing_method} />
            )}
            <RequestStatusBadge status={req.status} />
          </div>

          <Link
            href={`/requests/${req.id}`}
            className="block text-sm font-bold text-[#1E2E25] hover:text-[#2B6244]"
          >
            {req.item.title}
          </Link>

          <p className="text-xs text-[#4E6156]">
            {isIncoming ? "Pemohon: " : "Pemilik: "}
            <span className="font-semibold text-[#1E2E25]">
              {counterparty?.full_name ?? "Mahasiswa"}
            </span>
            {counterparty?.faculty ? ` (${counterparty.faculty})` : ""} &middot;{" "}
            {formatDateID(req.created_at)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end">
        <Button
          asChild
          size="sm"
          variant={isIncoming && req.status === "PENDING" ? "default" : "outline"}
        >
          <Link href={`/requests/${req.id}`}>
            {isIncoming && req.status === "PENDING" ? "Tinjau Pengajuan" : "Buka Catatan"}
          </Link>
        </Button>
      </div>
    </article>
  );
}

export function ActivityList({ requests, currentUserId }: ActivityListProps) {
  const incoming = requests.filter((r) => r.owner_id === currentUserId);
  const outgoing = requests.filter((r) => r.requester_id === currentUserId);
  const inProgress = requests.filter((r) => r.status === "PENDING" || r.status === "APPROVED");
  const completed = requests.filter((r) => r.status === "COMPLETED");

  function renderSection(list: ItemRequestWithDetails[], emptyTitle: string, emptyDesc: string) {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={Activity}
          title={emptyTitle}
          description={emptyDesc}
          actionLabel="Buka Katalog"
          actionHref="/explore"
        />
      );
    }
    return (
      <div className="divide-y divide-[#D4DDD6] overflow-hidden rounded-xl border border-[#D4DDD6] bg-white">
        {list.map((req) => (
          <RequestRow key={req.id} req={req} currentUserId={currentUserId} />
        ))}
      </div>
    );
  }

  return (
    <Tabs defaultValue="all">
      <TabsList aria-label="Filter buku aktivitas">
        <TabsTrigger value="all">Semua ({requests.length})</TabsTrigger>
        <TabsTrigger value="incoming">Masuk ({incoming.length})</TabsTrigger>
        <TabsTrigger value="outgoing">Keluar ({outgoing.length})</TabsTrigger>
        <TabsTrigger value="in-progress">Aktif ({inProgress.length})</TabsTrigger>
        <TabsTrigger value="completed">Selesai ({completed.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        {renderSection(
          requests,
          "Buku aktivitas masih kosong",
          "Belum ada catatan pengajuan donasi, pinjam, atau tukar barang.",
        )}
      </TabsContent>
      <TabsContent value="incoming">
        {renderSection(
          incoming,
          "Tidak ada permintaan masuk",
          "Pengajuan dari mahasiswa lain terhadap barang Anda akan tercatat di sini.",
        )}
      </TabsContent>
      <TabsContent value="outgoing">
        {renderSection(
          outgoing,
          "Tidak ada permintaan keluar",
          "Pengajuan yang Anda kirimkan ke barang mahasiswa lain akan muncul di sini.",
        )}
      </TabsContent>
      <TabsContent value="in-progress">
        {renderSection(
          inProgress,
          "Tidak ada sirkulasi yang sedang berjalan",
          "Permintaan yang menunggu persetujuan atau sedang dalam tahap serah terima dan peminjaman tampil di sini.",
        )}
      </TabsContent>
      <TabsContent value="completed">
        {renderSection(
          completed,
          "Belum ada sirkulasi selesai",
          "Arsip donasi, peminjaman yang telah dikembalikan, dan tukar barang yang tuntas tersimpan di sini.",
        )}
      </TabsContent>
    </Tabs>
  );
}
