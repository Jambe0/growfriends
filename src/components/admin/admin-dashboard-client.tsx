"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderPlus, ShieldAlert } from "lucide-react";
import {
  ItemStatusBadge,
  ReportStatusBadge,
  SharingMethodBadge,
} from "@/components/shared/status-badges";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  adminCreateCategoryAction,
  adminModerateItemAction,
  adminToggleCategoryAction,
  adminUpdateReportAction,
  adminUpdateUserAction,
} from "@/lib/actions/community";
import {
  formatDateID,
  REPORT_TARGET_LABELS,
  slugifyCategory,
} from "@/lib/utils/format";
import type {
  Category,
  ItemWithDetails,
  Profile,
  ReportStatus,
  ReportWithReporter,
} from "@/types/database";

interface AdminDashboardClientProps {
  currentAdminId: string;
  users: Profile[];
  items: ItemWithDetails[];
  categories: Category[];
  reports: ReportWithReporter[];
  stats: {
    totalUsers: number;
    suspendedUsers: number;
    totalItems: number;
    availableItems: number;
    openNeeds: number;
    completedTransactions: number;
    openReports: number;
  };
}

export function AdminDashboardClient({
  currentAdminId,
  users,
  items,
  categories,
  reports,
  stats,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catIcon, setCatIcon] = useState("package");
  const [catSortOrder, setCatSortOrder] = useState(categories.length + 1);
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});
  const [reportStatuses, setReportStatuses] = useState<Record<string, ReportStatus>>({});

  function runAdmin(fn: () => Promise<{ success: boolean; message?: string; error?: string }>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback({
        type: res.success ? "success" : "error",
        text: res.success
          ? res.message ?? "Perubahan berhasil disimpan."
          : res.error ?? "Gagal memproses tindakan admin.",
      });
      if (res.success) {
        router.refresh();
      }
    });
  }

  function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    runAdmin(async () => {
      const res = await adminCreateCategoryAction({
        name: catName,
        slug: slugifyCategory(catName),
        description: catDesc,
        icon_name: catIcon,
        sort_order: catSortOrder,
        is_active: true,
      });
      if (res.success) {
        setCatName("");
        setCatDesc("");
        setCatSortOrder((prev) => prev + 1);
      }
      return res;
    });
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <Alert variant={feedback.type === "success" ? "success" : "error"}>
          {feedback.text}
        </Alert>
      ) : null}

      <div className="grid grid-cols-2 divide-x divide-y divide-[#D9E2DB] overflow-hidden rounded-xl border border-[#D9E2DB] bg-white lg:grid-cols-4 lg:divide-y-0">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4E6156]">Pengguna Terdaftar</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#1E2E25]">{stats.totalUsers}</p>
          <p className="mt-0.5 text-xs text-[#4E6156]">{stats.suspendedUsers} ditangguhkan</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4E6156]">Barang Aktif</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#1E2E25]">{stats.totalItems}</p>
          <p className="mt-0.5 text-xs text-[#4E6156]">{stats.availableItems} tersedia</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4E6156]">Transaksi Selesai</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#2B6244]">
            {stats.completedTransactions}
          </p>
          <p className="mt-0.5 text-xs text-[#4E6156]">{stats.openNeeds} kebutuhan terbuka</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#B3531B]">Laporan Masuk</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#B3531B]">{stats.openReports}</p>
          <p className="mt-0.5 text-xs text-[#4E6156]">Total {reports.length} laporan</p>
        </div>
      </div>

      <Tabs defaultValue="reports">
        <TabsList aria-label="Tab moderasi administrator">
          <TabsTrigger value="reports">Laporan ({stats.openReports})</TabsTrigger>
          <TabsTrigger value="users">Anggota ({users.length})</TabsTrigger>
          <TabsTrigger value="items">Katalog ({items.length})</TabsTrigger>
          <TabsTrigger value="categories">Kategori ({categories.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="reports">
          {reports.length === 0 ? (
            <div className="rounded-xl border border-[#D4DDD6] bg-white p-8 text-center text-xs text-[#4A5D52]">
              Tidak ada laporan komunitas yang menunggu peninjauan.
            </div>
          ) : (
            <div className="divide-y divide-[#D4DDD6] overflow-hidden rounded-xl border border-[#D4DDD6] bg-white">
              {reports.map((report) => (
                <div key={report.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportStatusBadge status={report.status} />
                      <Badge variant="neutral">
                        {REPORT_TARGET_LABELS[report.target_type]}
                      </Badge>
                      <span className="text-xs text-[#4E6156]">
                        Pelapor: {report.reporter?.full_name ?? "Mahasiswa"} &middot;{" "}
                        {formatDateID(report.created_at)}
                      </span>
                    </div>
                    {report.target_type === "ITEM" ? (
                      <Link
                        href={`/items/${report.target_id}`}
                        className="text-xs font-semibold text-[#2B6244] hover:underline"
                      >
                        Periksa Barang
                      </Link>
                    ) : null}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#1B2A21]">{report.reason}</p>
                    {report.details ? (
                      <p className="mt-1 text-xs text-[#4A5D52]">{report.details}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                    <div className="flex-1 space-y-1">
                      <Label htmlFor={`admin-note-${report.id}`} className="text-xs">
                        Catatan Moderator
                      </Label>
                      <Input
                        id={`admin-note-${report.id}`}
                        value={reportNotes[report.id] ?? report.admin_notes ?? ""}
                        onChange={(e) =>
                          setReportNotes((prev) => ({
                            ...prev,
                            [report.id]: e.target.value,
                          }))
                        }
                        placeholder="Tulis keputusan moderasi..."
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <SelectField
                        aria-label={`Status laporan ${report.id}`}
                        value={reportStatuses[report.id] ?? report.status}
                        onChange={(e) =>
                          setReportStatuses((prev) => ({
                            ...prev,
                            [report.id]: e.target.value as ReportStatus,
                          }))
                        }
                        className="w-36 text-xs"
                      >
                        <option value="OPEN">Baru</option>
                        <option value="REVIEWED">Ditinjau</option>
                        <option value="RESOLVED">Selesai</option>
                        <option value="DISMISSED">Diabaikan</option>
                      </SelectField>
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          runAdmin(() =>
                            adminUpdateReportAction(
                              report.id,
                              reportStatuses[report.id] ?? report.status,
                              reportNotes[report.id] ?? report.admin_notes ?? "",
                            ),
                          )
                        }
                      >
                        Simpan
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="users">
          <div className="divide-y divide-[#D4DDD6] overflow-hidden rounded-xl border border-[#D4DDD6] bg-white">
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
              return (
                <div
                  key={u.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#1B2A21]">{u.full_name}</p>
                      <Badge variant={u.role === "ADMIN" ? "borrowing" : "default"}>
                        {u.role}
                      </Badge>
                      {u.is_suspended ? (
                        <Badge variant="destructive">Ditangguhkan</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#4E6156]">
                      NIM {u.nim} &middot; {u.university_email}
                    </p>
                    <p className="text-xs text-[#4A5D52]">
                      {u.faculty} &middot; {u.study_program}
                    </p>
                  </div>

                  {!isSelf ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={u.is_suspended ? "secondary" : "destructive"}
                        disabled={isPending}
                        onClick={() =>
                          runAdmin(() =>
                            adminUpdateUserAction(
                              u.id,
                              !u.is_suspended,
                              !u.is_suspended
                                ? "Ditangguhkan oleh administrator setelah evaluasi laporan."
                                : undefined,
                            ),
                          )
                        }
                      >
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        {u.is_suspended ? "Pulihkan Akun" : "Tangguhkan"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() =>
                          runAdmin(() =>
                            adminUpdateUserAction(
                              u.id,
                              u.is_suspended,
                              u.suspended_reason ?? undefined,
                              u.role === "ADMIN" ? "STUDENT" : "ADMIN",
                            ),
                          )
                        }
                      >
                        {u.role === "ADMIN" ? "Jadikan STUDENT" : "Jadikan ADMIN"}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-[#4E6156]">Akun aktif Anda</span>
                  )}
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="items">
          {items.length === 0 ? (
            <div className="rounded-xl border border-[#D4DDD6] bg-white p-8 text-center text-xs text-[#4A5D52]">
              Belum ada barang di katalog.
            </div>
          ) : (
            <div className="divide-y divide-[#D4DDD6] overflow-hidden rounded-xl border border-[#D4DDD6] bg-white">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SharingMethodBadge method={item.sharing_method} />
                      <ItemStatusBadge status={item.status} />
                      {item.is_removed ? <Badge variant="destructive">Diturunkan</Badge> : null}
                    </div>
                    <Link
                      href={`/items/${item.id}`}
                      className="block text-sm font-bold text-[#1B2A21] hover:text-[#23533A]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[#4E6156]">
                      {item.owner?.full_name ?? "Mahasiswa"} &middot; {item.category?.name ?? "-"} &middot;{" "}
                      {formatDateID(item.created_at)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant={item.is_removed ? "secondary" : "destructive"}
                    disabled={isPending}
                    onClick={() =>
                      runAdmin(() => adminModerateItemAction(item.id, !item.is_removed))
                    }
                  >
                    {item.is_removed ? "Pulihkan ke Katalog" : "Turunkan Barang"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-5">
          <form
            onSubmit={handleCreateCategory}
            className="grid gap-4 rounded-xl border border-[#D4DDD6] bg-white p-5 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <h2 className="text-base font-bold text-[#1B2A21]">Tambah Kategori Katalog</h2>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Nama Kategori</Label>
              <Input
                id="cat-name"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Contoh: Alat Olahraga & Seni"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-icon">Simbol</Label>
              <SelectField
                id="cat-icon"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
              >
                <option value="book-open">Buku</option>
                <option value="pen-tool">Alat Tulis</option>
                <option value="laptop">Elektronik</option>
                <option value="flask-conical">Praktikum</option>
                <option value="home">Perlengkapan Kos</option>
                <option value="shirt">Pakaian</option>
                <option value="package">Umum</option>
              </SelectField>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cat-desc">Keterangan Singkat</Label>
              <Input
                id="cat-desc"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Contoh barang yang termasuk dalam kategori ini..."
              />
            </div>
            <div className="flex items-end justify-between gap-4 sm:col-span-2">
              <div className="w-28 space-y-1.5">
                <Label htmlFor="cat-order">No. Urut</Label>
                <Input
                  id="cat-order"
                  type="number"
                  min={0}
                  value={catSortOrder}
                  onChange={(e) => setCatSortOrder(Number(e.target.value))}
                />
              </div>
              <Button type="submit" size="sm" disabled={isPending}>
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                Simpan Kategori
              </Button>
            </div>
          </form>

          <div className="divide-y divide-[#D4DDD6] overflow-hidden rounded-xl border border-[#D4DDD6] bg-white">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold tabular-nums text-[#4E6156]">
                      {cat.sort_order}.
                    </span>
                    <p className="text-sm font-bold text-[#1E2E25]">{cat.name}</p>
                    <Badge variant={cat.is_active ? "default" : "neutral"}>
                      {cat.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[#4E6156]">{cat.slug}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    runAdmin(() => adminToggleCategoryAction(cat.id, !cat.is_active))
                  }
                >
                  {cat.is_active ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
