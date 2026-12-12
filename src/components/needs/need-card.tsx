"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Edit, HandHelping, MessageSquare, Trash2 } from "lucide-react";
import { ReportDialog } from "@/components/shared/report-dialog";
import { NeedStatusBadge, SharingMethodBadge } from "@/components/shared/status-badges";
import { Alert } from "@/components/ui/alert";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteNeedAction,
  respondToNeedAction,
  updateNeedStatusAction,
} from "@/lib/actions/needs";
import { formatRelativeTimeID } from "@/lib/utils/format";
import type { AvailableItemOption } from "@/lib/data/queries";
import type { NeedWithDetails } from "@/types/database";

interface NeedCardProps {
  need: NeedWithDetails;
  currentUserId: string;
  isSuspended: boolean;
  myAvailableItems: AvailableItemOption[];
  isHighlighted?: boolean;
}

export function NeedCard({
  need,
  currentUserId,
  isSuspended,
  myAvailableItems,
  isHighlighted = false,
}: NeedCardProps) {
  const router = useRouter();
  const isOwner = need.owner_id === currentUserId;
  const [helpOpen, setHelpOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [offeredItemId, setOfferedItemId] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleRespond(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await respondToNeedAction({
        need_id: need.id,
        message,
        offered_item_id: offeredItemId || null,
        contact_note: contactNote || "",
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error ?? "Gagal mengirim respons." });
        return;
      }
      setFeedback({ type: "success", text: res.message ?? "Tawaran bantuan terkirim." });
      setMessage("");
      setOfferedItemId("");
      setContactNote("");
      router.refresh();
    });
  }

  function handleStatusToggle() {
    setCardError(null);
    const nextStatus = need.status === "OPEN" ? "FULFILLED" : "OPEN";
    startTransition(async () => {
      const res = await updateNeedStatusAction(need.id, nextStatus);
      if (!res.success) {
        setCardError(res.error ?? "Gagal memperbarui status kebutuhan.");
        return;
      }
      router.refresh();
    });
  }

  function handleDelete() {
    setCardError(null);
    startTransition(async () => {
      const res = await deleteNeedAction(need.id);
      if (!res.success) {
        setCardError(res.error ?? "Gagal menghapus kebutuhan.");
        return;
      }
      setDeleteOpen(false);
      router.refresh();
    });
  }

  const responses = need.responses ?? [];
  const leftBarClass =
    need.status === "OPEN" ? "border-l-4 border-l-[#9E4710]" : "border-l-4 border-l-[#23533A]";

  return (
    <article
      className={`rounded-xl border border-[#D4DDD6] bg-white p-5 ${leftBarClass} ${
        isHighlighted ? "ring-2 ring-[#23533A]" : ""
      }`}
    >
      {cardError ? (
        <div className="mb-4">
          <Alert variant="error">{cardError}</Alert>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <SharingMethodBadge method={need.preferred_method} />
          <NeedStatusBadge status={need.status} />
          {need.category ? (
            <span className="text-xs text-[#4E6156]">
              &middot; {need.category.name}
            </span>
          ) : null}
        </div>
        <span className="text-xs text-[#4E6156]">
          {formatRelativeTimeID(need.created_at)}
        </span>
      </div>

      <h2 className="mt-2.5 text-lg font-bold text-[#1E2E25]">{need.title}</h2>
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#33443A]">
        {need.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECE7] pt-3.5">
        <div className="flex items-center gap-2.5">
          <UserAvatar name={need.owner?.full_name} src={need.owner?.avatar_url} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#1E2E25]">
              {need.owner?.full_name ?? "Mahasiswa"}
            </p>
            <p className="truncate text-xs text-[#4E6156]">
              {need.owner?.faculty ?? "Kampus"} &middot; {need.owner?.study_program ?? "Mahasiswa"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner ? (
            <>
              <Button variant="secondary" size="sm" disabled={isPending} onClick={handleStatusToggle}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {need.status === "OPEN" ? "Tandai Terpenuhi" : "Buka Kembali"}
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/needs/${need.id}/edit`}>
                  <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                  Ubah
                </Link>
              </Button>
              <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#A62218] hover:bg-[#FEF2F1]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Hapus catatan kebutuhan?</DialogTitle>
                    <DialogDescription>
                      Postingan &quot;{need.title}&quot; dan seluruh respons akan dihapus permanen.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                      Batal
                    </Button>
                    <Button variant="destructive" disabled={isPending} onClick={handleDelete}>
                      {isPending ? "Menghapus..." : "Hapus Permanen"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <>
              <ReportDialog
                targetType="NEED"
                targetId={need.id}
                targetLabel="Kebutuhan"
                triggerVariant="ghost"
              />
              {need.status === "OPEN" && !isSuspended ? (
                <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
                  <DialogTrigger asChild>
                    <Button variant="warm" size="sm">
                      <HandHelping className="h-3.5 w-3.5" aria-hidden="true" />
                      Saya Bisa Membantu
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Bantu {need.owner?.full_name ?? "Teman"}</DialogTitle>
                      <DialogDescription>
                        Kirim tawaran bantuan untuk kebutuhan &quot;{need.title}&quot;.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRespond} className="space-y-4">
                      {feedback ? (
                        <Alert variant={feedback.type === "success" ? "success" : "error"}>
                          {feedback.text}
                        </Alert>
                      ) : null}

                      {myAvailableItems.length > 0 ? (
                        <div className="space-y-1.5">
                          <Label htmlFor={`offer-item-${need.id}`}>
                            Tautkan Barang dari Katalog Anda (opsional)
                          </Label>
                          <SelectField
                            id={`offer-item-${need.id}`}
                            value={offeredItemId}
                            onChange={(e) => setOfferedItemId(e.target.value)}
                          >
                            <option value="">Tanpa tautan barang</option>
                            {myAvailableItems.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.title}
                              </option>
                            ))}
                          </SelectField>
                        </div>
                      ) : null}

                      <div className="space-y-1.5">
                        <Label htmlFor={`offer-msg-${need.id}`}>Pesan Bantuan</Label>
                        <Textarea
                          id={`offer-msg-${need.id}`}
                          required
                          minLength={5}
                          rows={4}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Saya punya barang ini dan bisa dipinjamkan minggu ini..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`offer-contact-${need.id}`}>
                          Titik Temu / Waktu Koordinasi (opsional)
                        </Label>
                        <Input
                          id={`offer-contact-${need.id}`}
                          value={contactNote}
                          onChange={(e) => setContactNote(e.target.value)}
                          placeholder="Contoh: Selasa pukul 13.00 di Perpustakaan Pusat"
                        />
                      </div>

                      <DialogFooter>
                        <Button variant="outline" onClick={() => setHelpOpen(false)}>
                          Tutup
                        </Button>
                        <Button type="submit" disabled={isPending}>
                          {isPending ? "Mengirim..." : "Kirim Respons"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              ) : null}
            </>
          )}
        </div>
      </div>

      {responses.length > 0 ? (
        <div className="mt-4 divide-y divide-[#DCE4DE] rounded-lg border border-[#D9E2DB] bg-[#FAFBF8]">
          <div className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1E2E25]">
            <MessageSquare className="h-3.5 w-3.5 text-[#2B6244]" aria-hidden="true" />
            {isOwner ? `Respons masuk (${responses.length})` : `Respons Anda (${responses.length})`}
          </div>
          {responses.map((resp) => (
            <div key={resp.id} className="p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#1E2E25]">
                  {resp.responder?.full_name ?? "Mahasiswa"}
                </span>
                <span className="text-xs text-[#4E6156]">
                  {formatRelativeTimeID(resp.created_at)}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-line text-[#33443A]">{resp.message}</p>
              {resp.contact_note ? (
                <p className="mt-1.5 text-xs font-medium text-[#2B6244]">
                  Koordinasi: {resp.contact_note}
                </p>
              ) : null}
              {resp.offered_item ? (
                <div className="mt-1.5">
                  <Link
                    href={`/items/${resp.offered_item.id}`}
                    className="font-bold text-[#23533A] underline"
                  >
                    Barang ditautkan: {resp.offered_item.title}
                  </Link>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}
