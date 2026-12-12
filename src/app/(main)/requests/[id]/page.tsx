import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Mail,
  MapPin,
  Package,
  Phone,
  Repeat2,
  Tag,
} from "lucide-react";
import { RequestWorkflowActions } from "@/components/requests/request-workflow-actions";
import { ReportDialog } from "@/components/shared/report-dialog";
import { RequestStatusBadge, SharingMethodBadge } from "@/components/shared/status-badges";
import { UserAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getRequestById } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import {
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  TRANSACTION_STATUS_LABELS,
} from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Detail Permintaan",
};

const NEGOTIATION_ACTION_LABELS = {
  INITIAL_OFFER: "Tawaran Awal",
  COUNTER_OFFER: "Harga Balasan",
  ACCEPTED: "Harga Disepakati",
  REJECTED: "Penawaran Ditolak",
};

export default async function RequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user, profile } = await requireAuthenticatedContext(`/requests/${id}`);

  const { request, counterpartyContact } = await getRequestById(supabase, id);
  if (!request) {
    notFound();
  }

  const isOwner = request.owner_id === user.id;
  const isRequester = request.requester_id === user.id;
  if (!isOwner && !isRequester && profile.role !== "ADMIN") {
    notFound();
  }

  const isBuyout = request.request_type === "BUYOUT";
  const counterparty = isOwner ? request.requester : request.owner;
  const tx = request.transaction;
  const cover = request.item.images?.[0];

  const steps = isBuyout
    ? [
        { num: 1, label: "Penawaran dikirim", done: true },
        {
          num: 2,
          label: "Harga disepakati",
          done: request.status === "APPROVED" || request.status === "COMPLETED",
        },
        {
          num: 3,
          label: "Serah terima dua pihak",
          done: Boolean(tx?.handover_confirmed_by_owner && tx?.handover_confirmed_by_requester),
        },
        { num: 4, label: "Pembelian selesai", done: request.status === "COMPLETED" },
      ]
    : [
        { num: 1, label: "Pengajuan dikirim", done: true },
        {
          num: 2,
          label: "Disetujui pemilik",
          done: request.status === "APPROVED" || request.status === "COMPLETED",
        },
        {
          num: 3,
          label: "Serah terima dua pihak",
          done: Boolean(tx?.handover_confirmed_by_owner && tx?.handover_confirmed_by_requester),
        },
        ...(request.sharing_method === "BORROWING"
          ? [
              {
                num: 4,
                label: "Peminjam tandai kembali",
                done: Boolean(tx?.return_confirmed_by_borrower),
              },
              {
                num: 5,
                label: "Pemilik konfirmasi kembali",
                done: Boolean(tx?.return_confirmed_by_owner),
              },
            ]
          : [{ num: 4, label: "Transaksi selesai", done: request.status === "COMPLETED" }]),
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E2DB] pb-2.5 sm:pb-3.5">
        <Link
          href="/activity"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#1E2E25] hover:text-[#2B6244] sm:text-xs"
        >
          <ArrowLeft className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          Kembali ke Aktivitas
        </Link>

        {counterparty ? (
          <ReportDialog
            targetType="USER"
            targetId={counterparty.id}
            targetLabel="Pengguna"
          />
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6ECE7] bg-[#FAFBF8] px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isBuyout ? (
                <Badge variant="warning">
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  Tawar Beli
                </Badge>
              ) : (
                <SharingMethodBadge method={request.sharing_method} />
              )}
              <RequestStatusBadge status={request.status} />
              {tx ? (
                <span className="rounded-md border border-[#D9E2DB] bg-white px-2 py-0.5 text-xs font-medium text-[#3B4C42]">
                  {TRANSACTION_STATUS_LABELS[tx.status]}
                </span>
              ) : null}
            </div>
            <h1 className="mt-2 text-xl font-bold text-[#1E2E25] sm:text-2xl">
              {request.item.title}
            </h1>
          </div>
          <span className="text-xs text-[#4E6156]">{formatDateTimeID(request.created_at)}</span>
        </div>

        <div
          className={`grid grid-cols-2 divide-x divide-y divide-[#E6ECE7] sm:divide-y-0 ${
            steps.length === 5 ? "sm:grid-cols-5" : "sm:grid-cols-4"
          }`}
        >
          {steps.map((step, index) => (
            <div
              key={step.num}
              className={`p-3.5 ${step.done ? "bg-[#E6F0E8]/55" : "bg-white"} ${
                steps.length === 5 && index === 4 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#4E6156]">Tahap {step.num}</span>
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#2B6244]" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 text-[#C0CEC4]" aria-hidden="true" />
                )}
              </div>
              <p
                className={`mt-1.5 text-xs ${
                  step.done ? "font-semibold text-[#1E2E25]" : "text-[#4E6156]"
                }`}
              >
                {step.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
            <div className="flex items-start gap-4 border-b border-[#E6ECE7] p-5">
              <div className="relative h-18 w-22 shrink-0 overflow-hidden rounded-lg border border-[#D9E2DB] bg-[#ECF1EC]">
                {cover ? (
                  <Image
                    src={cover.public_url}
                    alt={request.item.title}
                    fill
                    sizes="88px"
                    className="object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#6B9C78]">
                    <Package className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#4E6156]">Barang</p>
                <Link
                  href={`/items/${request.item.id}`}
                  className="mt-0.5 block text-base font-bold text-[#1E2E25] hover:text-[#2B6244]"
                >
                  {request.item.title}
                </Link>
                {request.item.location_note ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#4E6156]">
                    <MapPin className="h-3.5 w-3.5 text-[#2B6244]" aria-hidden="true" />
                    {request.item.location_note}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-4 p-5 text-sm">
              {isBuyout ? (
                <div className="grid gap-3 rounded-lg border border-[#EBCDB6] bg-[#FDF4EC] p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-[#7D360A]">Tawaran Awal</p>
                    <p className="mt-0.5 font-bold text-[#1E2E25]">
                      {formatRupiah(request.offered_price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7D360A]">
                      {request.agreed_price ? "Harga Disepakati" : "Harga Aktif Saat Ini"}
                    </p>
                    <p className="mt-0.5 font-bold text-[#2B6244]">
                      {formatRupiah(request.agreed_price ?? request.current_offer_price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7D360A]">Patokan Pemilik</p>
                    <p className="mt-0.5 font-semibold text-[#1E2E25]">
                      {request.item.buyout_reference_price
                        ? formatRupiah(request.item.buyout_reference_price)
                        : "Fleksibel"}
                    </p>
                  </div>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-semibold text-[#4E6156]">Pesan Pemohon</p>
                <p className="mt-1.5 whitespace-pre-line rounded-lg border border-[#E6ECE7] bg-[#FAFBF8] p-3.5 text-[#1E2E25]">
                  {request.message}
                </p>
              </div>

              {!isBuyout && request.sharing_method === "BORROWING" ? (
                <div className="rounded-lg border border-[#BDD0E8] bg-[#ECF3FB]/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-[#1A436B]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    Jadwal Peminjaman
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-[#4E6156]">Mulai</p>
                      <p className="text-sm font-semibold text-[#1E2E25]">
                        {formatDateID(request.borrow_start_date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#4E6156]">Pengembalian</p>
                      <p className="text-sm font-semibold text-[#1E2E25]">
                        {formatDateID(request.borrow_end_date)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {!isBuyout && request.sharing_method === "EXCHANGE" ? (
                <div className="rounded-lg border border-[#EBCDB6] bg-[#FDF4EC] p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-[#7D360A]">
                    <Repeat2 className="h-4 w-4" aria-hidden="true" />
                    Barang yang Ditawarkan
                  </p>
                  <p className="mt-1.5 font-bold text-[#1E2E25]">{request.exchange_item_title}</p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#3B4C42]">
                    {request.exchange_item_description}
                  </p>
                </div>
              ) : null}

              {request.owner_note ? (
                <div>
                  <p className="text-xs font-semibold text-[#4E6156]">Catatan Pemilik</p>
                  <p className="mt-1 rounded-lg border border-[#D9E2DB] bg-white p-3.5 text-[#1E2E25]">
                    {request.owner_note}
                  </p>
                </div>
              ) : null}

              {tx?.handover_location ? (
                <div>
                  <p className="text-xs font-semibold text-[#4E6156]">Titik Serah Terima</p>
                  <p className="mt-1 font-semibold text-[#1E2E25]">{tx.handover_location}</p>
                </div>
              ) : null}
            </div>
          </div>

          {isBuyout && request.negotiations.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
              <div className="border-b border-[#E6ECE7] bg-[#FAFBF8] px-5 py-3.5">
                <h2 className="text-sm font-bold text-[#1E2E25]">Riwayat Negosiasi Harga</h2>
              </div>
              <ol className="divide-y divide-[#E6ECE7]">
                {request.negotiations.map((entry) => {
                  const actorIsOwner = entry.actor_id === request.owner_id;
                  return (
                    <li key={entry.id} className="p-4 sm:px-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              entry.action === "ACCEPTED"
                                ? "default"
                                : entry.action === "REJECTED"
                                  ? "destructive"
                                  : "warning"
                            }
                          >
                            {NEGOTIATION_ACTION_LABELS[entry.action]}
                          </Badge>
                          <span className="text-xs font-semibold text-[#1E2E25]">
                            {entry.actor?.full_name ?? (actorIsOwner ? "Pemilik" : "Pemohon")} (
                            {actorIsOwner ? "Pemilik" : "Pemohon"})
                          </span>
                        </div>
                        <span className="text-sm font-bold text-[#1E2E25]">
                          {formatRupiah(entry.proposed_price)}
                        </span>
                      </div>
                      {entry.note ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4E6156]">
                          {entry.note}
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-[#6E7E74]">
                        {formatDateTimeID(entry.created_at)}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : null}
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-[#D9E2DB] bg-white p-5">
            <p className="text-xs font-semibold text-[#4E6156]">
              {isOwner ? "Pemohon" : "Pemilik Barang"}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <UserAvatar
                name={counterparty?.full_name}
                src={counterparty?.avatar_url}
                size="lg"
              />
              <div className="min-w-0">
                <p className="truncate font-bold text-[#1E2E25]">
                  {counterparty?.full_name ?? "Mahasiswa"}
                </p>
                <p className="truncate text-xs text-[#4E6156]">
                  {counterparty?.faculty ?? "Fakultas"}
                </p>
                <p className="truncate text-xs font-medium text-[#2B6244]">
                  {counterparty?.study_program ?? "Program Studi"}
                </p>
              </div>
            </div>

            {request.status === "APPROVED" || request.status === "COMPLETED" ? (
              <div className="mt-4 rounded-lg border border-[#B4CEBC] bg-[#E6F0E8]/60 p-3.5 text-xs">
                <p className="font-semibold text-[#1E4731]">Kontak Koordinasi</p>
                {counterpartyContact?.show_contact_on_approved ? (
                  <div className="mt-2 space-y-1.5 text-[#1E2E25]">
                    {counterpartyContact.university_email ? (
                      <p className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-[#2B6244]" aria-hidden="true" />
                        <a
                          href={`mailto:${counterpartyContact.university_email}`}
                          className="font-medium underline"
                        >
                          {counterpartyContact.university_email}
                        </a>
                      </p>
                    ) : null}
                    {counterpartyContact.contact_whatsapp ? (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-[#2B6244]" aria-hidden="true" />
                        <span>{counterpartyContact.contact_whatsapp}</span>
                      </p>
                    ) : (
                      <p className="text-[#4E6156]">
                        Nomor WhatsApp belum dicantumkan di profil.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-[#4E6156]">
                    Kontak otomatis tidak diaktifkan pada profil pengguna ini.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 border-t border-[#E6ECE7] pt-3 text-xs text-[#4E6156]">
                Kontak koordinasi terbuka setelah pengajuan disetujui.
              </p>
            )}
          </div>

          {isOwner || isRequester ? (
            <RequestWorkflowActions request={request} currentUserId={user.id} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
