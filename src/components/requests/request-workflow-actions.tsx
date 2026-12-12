"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, CheckCircle2, Handshake, RotateCcw, XCircle } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  acceptBuyoutOfferAction,
  approveItemRequestAction,
  cancelItemRequestAction,
  confirmBorrowReturnByBorrowerAction,
  confirmBorrowReturnByOwnerAction,
  confirmHandoverAction,
  counterBuyoutOfferAction,
  rejectItemRequestAction,
} from "@/lib/actions/requests";
import { formatRupiah } from "@/lib/utils/format";
import type { ItemRequestWithDetails } from "@/types/database";

interface RequestWorkflowActionsProps {
  request: ItemRequestWithDetails;
  currentUserId: string;
}

const MAX_NEGOTIATION_ROUNDS = 5;

export function RequestWorkflowActions({
  request,
  currentUserId,
}: RequestWorkflowActionsProps) {
  const router = useRouter();
  const isOwner = request.owner_id === currentUserId;
  const isRequester = request.requester_id === currentUserId;
  const isBuyout = request.request_type === "BUYOUT";
  const tx = request.transaction;

  const [ownerNote, setOwnerNote] = useState("");
  const [counterPrice, setCounterPrice] = useState<string>(
    request.current_offer_price ? String(request.current_offer_price) : "",
  );
  const [counterNote, setCounterNote] = useState("");
  const [handoverLocation, setHandoverLocation] = useState(
    tx?.handover_location ?? request.handover_note ?? request.item.location_note ?? "",
  );
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(fn: () => Promise<{ success: boolean; message?: string; error?: string }>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.success) {
        setFeedback({ type: "error", text: res.error ?? "Gagal memproses tindakan." });
        return;
      }
      setFeedback({ type: "success", text: res.message ?? "Status diperbarui." });
      setCounterNote("");
      router.refresh();
    });
  }

  if (request.status === "COMPLETED") {
    return (
      <Alert variant="success" title="Transaksi selesai">
        {isBuyout && request.agreed_price
          ? `Serah terima pembelian pada harga ${formatRupiah(request.agreed_price)} telah selesai.`
          : "Seluruh proses serah terima telah tuntas."}
      </Alert>
    );
  }

  if (request.status === "REJECTED" || request.status === "CANCELLED") {
    return (
      <Alert variant="info">
        {isBuyout ? "Penawaran" : "Permintaan"} ini telah{" "}
        {request.status === "REJECTED" ? "ditolak" : "dibatalkan"}.
      </Alert>
    );
  }

  const isMyTurnToRespond =
    isBuyout && request.status === "PENDING" && request.last_offer_by !== currentUserId;
  const canCounter = isMyTurnToRespond && request.negotiation_round < MAX_NEGOTIATION_ROUNDS;
  const parsedCounterPrice = Number(counterPrice);
  const currentOffer = request.current_offer_price ?? 0;
  const priceDirectionHint =
    parsedCounterPrice > 0 && currentOffer > 0 && parsedCounterPrice !== currentOffer
      ? parsedCounterPrice > currentOffer
        ? `Naik ${formatRupiah(parsedCounterPrice - currentOffer)} dari tawaran saat ini`
        : `Turun ${formatRupiah(currentOffer - parsedCounterPrice)} dari tawaran saat ini`
      : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isBuyout && request.status === "PENDING" ? "Negosiasi Harga" : "Status Serah Terima"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback ? (
          <Alert variant={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </Alert>
        ) : null}

        {isBuyout && request.status === "PENDING" ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#EBCDB6] bg-[#FDF4EC] p-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#7D360A]">
                <span className="font-semibold">Penawaran Aktif</span>
                <span>
                  Putaran {request.negotiation_round} dari {MAX_NEGOTIATION_ROUNDS}
                </span>
              </div>
              <p className="mt-1 text-2xl font-bold text-[#1E2E25]">
                {formatRupiah(request.current_offer_price)}
              </p>
              <p className="mt-1 text-xs text-[#4E6156]">
                {isMyTurnToRespond
                  ? "Giliran kamu untuk menerima, mengajukan harga balasan, atau menolak."
                  : "Menunggu respons dari pihak lainnya sebelum kamu dapat mengubah harga."}
              </p>
            </div>

            {isMyTurnToRespond ? (
              <div className="space-y-4">
                <div className="space-y-2 rounded-lg border border-[#B4CEBC] bg-[#E6F0E8]/55 p-3.5">
                  <Label htmlFor="buyout-handover-note" className="text-xs">
                    Titik Temu Serah Terima (opsional jika langsung setuju)
                  </Label>
                  <Input
                    id="buyout-handover-note"
                    value={handoverLocation}
                    onChange={(e) => setHandoverLocation(e.target.value)}
                    placeholder="Perpustakaan Pusat / Kantin Fakultas"
                  />
                  <Button
                    className="w-full"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => acceptBuyoutOfferAction(request.id, handoverLocation))
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Sepakati Harga {formatRupiah(request.current_offer_price)}
                  </Button>
                </div>

                {canCounter ? (
                  <div className="space-y-3 rounded-lg border border-[#D9E2DB] bg-[#FAFBF8] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#1E2E25]">
                      <ArrowUpDown className="h-4 w-4 text-[#B3531B]" aria-hidden="true" />
                      Ajukan Harga Balasan
                    </p>
                    <p className="text-xs text-[#4E6156]">
                      {isOwner
                        ? "Minta kenaikan jika terlalu rendah, atau turunkan jika merasa terlalu tinggi untuk teman kampus."
                        : "Ajukan harga tawar balik yang lebih sesuai sebelum putaran negosiasi berakhir."}
                    </p>

                    <div className="space-y-1.5">
                      <Label htmlFor="counter-price-input">Nominal Baru (Rp)</Label>
                      <Input
                        id="counter-price-input"
                        type="number"
                        min={1000}
                        max={50000000}
                        step={1000}
                        value={counterPrice}
                        onChange={(e) => setCounterPrice(e.target.value)}
                      />
                      {priceDirectionHint ? (
                        <p className="text-xs font-medium text-[#2B6244]">{priceDirectionHint}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="counter-note-input">Alasan Singkat (opsional)</Label>
                      <Textarea
                        id="counter-note-input"
                        rows={2}
                        value={counterNote}
                        onChange={(e) => setCounterNote(e.target.value)}
                        placeholder={
                          isOwner
                            ? "Contoh: Kondisinya masih baru lengkap dus, boleh di harga ini?"
                            : "Contoh: Budget mahasiswa saya pas di nominal ini."
                        }
                      />
                    </div>

                    <Button
                      variant="warm"
                      className="w-full"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() =>
                          counterBuyoutOfferAction({
                            request_id: request.id,
                            new_price: Number(counterPrice),
                            note: counterNote,
                          }),
                        )
                      }
                    >
                      Kirim Harga Balasan
                    </Button>
                  </div>
                ) : (
                  <Alert variant="warning">
                    Batas 5 putaran negosiasi telah tercapai. Silakan sepakati harga terakhir atau akhiri penawaran.
                  </Alert>
                )}

                {isOwner ? (
                  <Button
                    variant="destructive"
                    className="w-full"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => rejectItemRequestAction(request.id, counterNote))
                    }
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Tolak Penawaran
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full text-[#A62218] hover:bg-[#FEF2F1]"
                    disabled={isPending}
                    onClick={() => runAction(() => cancelItemRequestAction(request.id))}
                  >
                    Batalkan Penawaran
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <Alert variant="info">
                  Harga {formatRupiah(request.current_offer_price)} sudah kamu kirim. Menunggu pihak lainnya menerima, membalas, atau menolak.
                </Alert>
                {isRequester ? (
                  <Button
                    variant="outline"
                    className="w-full text-[#A62218] hover:bg-[#FEF2F1]"
                    disabled={isPending}
                    onClick={() => runAction(() => cancelItemRequestAction(request.id))}
                  >
                    Batalkan Penawaran
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {!isBuyout && request.status === "PENDING" && isOwner ? (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="owner-decision-note">Pesan Balasan (opsional)</Label>
              <Textarea
                id="owner-decision-note"
                rows={3}
                value={ownerNote}
                onChange={(e) => setOwnerNote(e.target.value)}
                placeholder="Boleh, kita ketemu besok siang di perpustakaan ya."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="owner-handover-note">Titik Temu (opsional)</Label>
              <Input
                id="owner-handover-note"
                value={handoverLocation}
                onChange={(e) => setHandoverLocation(e.target.value)}
                placeholder="Lobby Gedung Kuliah Bersama"
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                className="flex-1"
                disabled={isPending}
                onClick={() =>
                  runAction(() =>
                    approveItemRequestAction(request.id, ownerNote, handoverLocation),
                  )
                }
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Setujui
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={isPending}
                onClick={() =>
                  runAction(() => rejectItemRequestAction(request.id, ownerNote))
                }
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Tolak
              </Button>
            </div>
          </div>
        ) : null}

        {!isBuyout && request.status === "PENDING" && isRequester ? (
          <div className="space-y-3">
            <Alert variant="info">Menunggu persetujuan pemilik barang.</Alert>
            <Button
              variant="outline"
              className="w-full text-[#A62218] hover:bg-[#FEF2F1]"
              disabled={isPending}
              onClick={() => runAction(() => cancelItemRequestAction(request.id))}
            >
              Batalkan Permintaan
            </Button>
          </div>
        ) : null}

        {request.status === "APPROVED" && tx ? (
          <div className="space-y-4">
            {isBuyout && request.agreed_price ? (
              <Alert variant="success" title={`Harga disepakati: ${formatRupiah(request.agreed_price)}`}>
                Lakukan pembayaran langsung (tunai/transfer) saat serah terima barang di kampus, lalu keduanya menekan konfirmasi di bawah.
              </Alert>
            ) : null}

            {!(tx.handover_confirmed_by_owner && tx.handover_confirmed_by_requester) ? (
              <div className="space-y-3 rounded-lg border border-[#D9E2DB] bg-[#FAFBF8] p-4">
                <p className="text-sm font-bold text-[#1E2E25]">Konfirmasi Serah Terima</p>

                <div className="space-y-1.5">
                  <Label htmlFor="handover-loc-input">Lokasi Temu</Label>
                  <Input
                    id="handover-loc-input"
                    value={handoverLocation}
                    onChange={(e) => setHandoverLocation(e.target.value)}
                    placeholder="Gazebo Fakultas / Perpustakaan"
                  />
                </div>

                {(isOwner && !tx.handover_confirmed_by_owner) ||
                (isRequester && !tx.handover_confirmed_by_requester) ? (
                  <Button
                    className="w-full"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => confirmHandoverAction(request.id, handoverLocation))
                    }
                  >
                    <Handshake className="h-4 w-4" aria-hidden="true" />
                    {isOwner ? "Barang Sudah Diserahkan" : "Barang Sudah Diterima"}
                  </Button>
                ) : (
                  <Alert variant="info">
                    Konfirmasimu sudah tercatat. Menunggu pihak satunya.
                  </Alert>
                )}

                {isRequester ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-[#A62218] hover:bg-[#FEF2F1]"
                    disabled={isPending}
                    onClick={() => runAction(() => cancelItemRequestAction(request.id))}
                  >
                    Batalkan {isBuyout ? "Pembelian" : "Permintaan"}
                  </Button>
                ) : null}
              </div>
            ) : null}

            {!isBuyout && request.sharing_method === "BORROWING" ? (
              <div className="space-y-3 rounded-lg border border-[#BDD0E8] bg-[#ECF3FB]/60 p-4">
                <p className="text-sm font-bold text-[#1A436B]">Pengembalian Pinjaman</p>

                {isRequester ? (
                  tx.return_confirmed_by_borrower ? (
                    <Alert variant="info">
                      Sudah ditandai kembali. Menunggu konfirmasi pemilik.
                    </Alert>
                  ) : (
                    <Button
                      className="w-full"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => confirmBorrowReturnByBorrowerAction(request.id))
                      }
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Tandai Sudah Dikembalikan
                    </Button>
                  )
                ) : null}

                {isOwner ? (
                  <Button
                    className="w-full"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => confirmBorrowReturnByOwnerAction(request.id))
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Konfirmasi Barang Kembali
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
