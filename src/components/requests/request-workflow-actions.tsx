"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Handshake, RotateCcw, XCircle } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  approveItemRequestAction,
  cancelItemRequestAction,
  confirmBorrowReturnByBorrowerAction,
  confirmBorrowReturnByOwnerAction,
  confirmHandoverAction,
  rejectItemRequestAction,
} from "@/lib/actions/requests";
import type { ItemRequestWithDetails } from "@/types/database";

interface RequestWorkflowActionsProps {
  request: ItemRequestWithDetails;
  currentUserId: string;
}

export function RequestWorkflowActions({
  request,
  currentUserId,
}: RequestWorkflowActionsProps) {
  const router = useRouter();
  const isOwner = request.owner_id === currentUserId;
  const isRequester = request.requester_id === currentUserId;
  const tx = request.transaction;

  const [ownerNote, setOwnerNote] = useState("");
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
      router.refresh();
    });
  }

  if (request.status === "COMPLETED") {
    return (
      <Alert variant="success" title="Transaksi selesai">
        Seluruh proses serah terima telah tuntas.
      </Alert>
    );
  }

  if (request.status === "REJECTED" || request.status === "CANCELLED") {
    return (
      <Alert variant="info">
        Permintaan ini telah {request.status === "REJECTED" ? "ditolak" : "dibatalkan"}.
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status Serah Terima</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback ? (
          <Alert variant={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </Alert>
        ) : null}

        {request.status === "PENDING" && isOwner ? (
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

        {request.status === "PENDING" && isRequester ? (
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
                    Batalkan Permintaan
                  </Button>
                ) : null}
              </div>
            ) : null}

            {request.sharing_method === "BORROWING" ? (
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
