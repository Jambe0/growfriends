"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { submitReportAction } from "@/lib/actions/community";
import type { ReportTargetType } from "@/types/database";
import { Alert } from "@/components/ui/alert";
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
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Textarea } from "@/components/ui/textarea";

const REPORT_REASONS = [
  "Informasi tidak sesuai kondisi sebenarnya",
  "Barang terlarang atau tidak layak pakai",
  "Mengandung unsur jual beli / komersial",
  "Spam atau konten tidak pantas",
  "Penyalahgunaan akun",
];

interface ReportDialogProps {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  triggerVariant?: "ghost" | "outline";
}

export function ReportDialog({
  targetType,
  targetId,
  targetLabel,
  triggerVariant = "outline",
}: ReportDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await submitReportAction({
        target_type: targetType,
        target_id: targetId,
        reason,
        details,
      });
      if (res.success) {
        setFeedback({ type: "success", text: res.message ?? "Laporan terkirim." });
        setDetails("");
      } else {
        setFeedback({ type: "error", text: res.error ?? "Gagal mengirim laporan." });
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size="sm">
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Laporkan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Laporkan {targetLabel}</DialogTitle>
          <DialogDescription>
            Laporan akan diteruskan ke moderator kampus untuk ditinjau.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {feedback ? (
            <Alert variant={feedback.type === "success" ? "success" : "error"}>
              {feedback.text}
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={`report-reason-${targetId}`}>Alasan</Label>
            <SelectField
              id={`report-reason-${targetId}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {REPORT_REASONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </SelectField>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`report-details-${targetId}`}>Catatan tambahan (opsional)</Label>
            <Textarea
              id={`report-details-${targetId}`}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Tuliskan keterangan singkat..."
              maxLength={1500}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Tutup
            </Button>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? "Mengirim..." : "Kirim Laporan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
