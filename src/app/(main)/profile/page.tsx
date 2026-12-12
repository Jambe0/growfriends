import type { Metadata } from "next";
import Link from "next/link";
import { Activity, CheckCircle2, Package } from "lucide-react";
import { ItemCard } from "@/components/items/item-card";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { EmptyState } from "@/components/shared/empty-state";
import { RequestStatusBadge, SharingMethodBadge } from "@/components/shared/status-badges";
import { UserAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getUserItems, getUserRequests } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import { formatDateID } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Profil Mahasiswa",
};

export default async function ProfilePage() {
  const { supabase, user, profile } = await requireAuthenticatedContext("/profile");

  const [myItems, myRequests] = await Promise.all([
    getUserItems(supabase, user.id, profile),
    getUserRequests(supabase, user.id),
  ]);

  const activeRequests = myRequests.filter(
    (r) => r.status === "PENDING" || r.status === "APPROVED",
  );
  const completedRequests = myRequests.filter((r) => r.status === "COMPLETED");

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
        <div className="grid divide-y divide-[#D9E2DB] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="flex items-start gap-3.5 p-4 sm:items-center sm:gap-4 sm:p-6 lg:col-span-8">
            <UserAvatar name={profile.full_name} src={profile.avatar_url} size="xl" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-[#1E2E25] sm:text-2xl">
                  {profile.full_name}
                </h1>
                <Badge variant={profile.role === "ADMIN" ? "borrowing" : "default"}>
                  {profile.role === "ADMIN" ? "Administrator" : "Mahasiswa"}
                </Badge>
              </div>
              <p className="text-xs font-medium text-[#4E6156] sm:text-sm">
                {profile.faculty} &middot; {profile.study_program}
              </p>
              <p className="break-all text-xs text-[#4E6156]">
                NIM {profile.nim} &middot; {profile.university_email}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#D9E2DB] bg-[#FAFBF8] text-center lg:col-span-4">
            <div className="flex flex-col justify-center px-2 py-3.5 sm:p-4">
              <p className="text-xl font-bold tabular-nums text-[#1E2E25] sm:text-2xl">{myItems.length}</p>
              <p className="mt-0.5 text-xs font-medium text-[#4E6156]">Barang</p>
            </div>
            <div className="flex flex-col justify-center px-2 py-3.5 sm:p-4">
              <p className="text-xl font-bold tabular-nums text-[#1E2E25] sm:text-2xl">
                {activeRequests.length}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#4E6156]">Aktif</p>
            </div>
            <div className="flex flex-col justify-center px-2 py-3.5 sm:p-4">
              <p className="text-xl font-bold tabular-nums text-[#2B6244] sm:text-2xl">
                {completedRequests.length}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#4E6156]">Selesai</p>
            </div>
          </div>
        </div>
      </section>

      <Tabs defaultValue="items">
        <TabsList aria-label="Bagian profil mahasiswa">
          <TabsTrigger value="items">Barang Saya ({myItems.length})</TabsTrigger>
          <TabsTrigger value="active">Aktif ({activeRequests.length})</TabsTrigger>
          <TabsTrigger value="completed">Selesai ({completedRequests.length})</TabsTrigger>
          <TabsTrigger value="identity">Identitas & Privasi Kontak</TabsTrigger>
        </TabsList>

        <TabsContent value="items">
          {myItems.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Belum ada barang yang dipasang"
              description="Barang yang Anda bagikan akan tampil di sini."
              actionLabel="Pasang Barang"
              actionHref="/items/create"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {myItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="active">
          {activeRequests.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="Tidak ada permintaan aktif"
              description="Permintaan masuk maupun keluar yang sedang berjalan akan muncul di sini."
              actionLabel="Buka Katalog"
              actionHref="/explore"
            />
          ) : (
            <div className="divide-y divide-[#D9E2DB] overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
              {activeRequests.map((req) => (
                <Link
                  key={req.id}
                  href={`/requests/${req.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-[#FAFBF8]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SharingMethodBadge method={req.sharing_method} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                    <p className="text-sm font-bold text-[#1E2E25]">{req.item.title}</p>
                    <p className="text-xs text-[#4E6156]">
                      Diajukan {formatDateID(req.created_at)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#2B6244]">Buka Detail</span>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completedRequests.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Belum ada transaksi selesai"
              description="Riwayat donasi, peminjaman yang telah kembali, dan tukar barang Anda tercatat di sini."
            />
          ) : (
            <div className="divide-y divide-[#D9E2DB] overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
              {completedRequests.map((req) => (
                <Link
                  key={req.id}
                  href={`/requests/${req.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-[#FAFBF8]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SharingMethodBadge method={req.sharing_method} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                    <p className="text-sm font-bold text-[#1E2E25]">{req.item.title}</p>
                    <p className="text-xs text-[#4E6156]">
                      Selesai {formatDateID(req.transaction?.completed_at ?? req.updated_at)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#2B6244]">Lihat Riwayat</span>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="identity">
          <ProfileEditor profile={profile} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
