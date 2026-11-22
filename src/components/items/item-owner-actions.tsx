"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit, Eye, EyeOff, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteItemAction, toggleItemAvailabilityAction } from "@/lib/actions/items";
import type { ItemStatus } from "@/types/database";

export function ItemOwnerActions({
  itemId,
  itemTitle,
  status,
}: {
  itemId: string;
  itemTitle: string;
  status: ItemStatus;
}) {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggleAvailability() {
    setError(null);
    const next = status === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE";
    startTransition(async () => {
      const res = await toggleItemAvailabilityAction(itemId, next);
      if (!res.success) {
        setError(res.error ?? "Gagal mengubah status.");
      } else {
        router.refresh();
      }
    });
  }

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const res = await deleteItemAction(itemId);
      if (!res.success) {
        setError(res.error ?? "Gagal menghapus barang.");
        return;
      }
      setDeleteOpen(false);
      router.push("/profile");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Barang Milikmu</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {error ? <Alert variant="error">{error}</Alert> : null}

        <Button asChild className="w-full">
          <Link href={`/items/${itemId}/edit`}>
            <Edit className="h-4 w-4" aria-hidden="true" />
            Edit Barang
          </Link>
        </Button>

        {status !== "PENDING" ? (
          <Button
            variant="outline"
            className="w-full"
            disabled={isPending}
            onClick={handleToggleAvailability}
          >
            {status === "AVAILABLE" ? (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Tandai Tidak Tersedia
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                Tandai Tersedia
              </>
            )}
          </Button>
        ) : (
          <Alert variant="info">
            Barang sedang dalam proses serah terima. Lihat di{" "}
            <Link href="/activity" className="font-semibold underline">
              Aktivitas
            </Link>
            .
          </Alert>
        )}

        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              className="w-full text-[#A62218] hover:bg-[#FEF2F1]"
              disabled={status === "PENDING"}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Hapus Barang
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hapus barang ini?</DialogTitle>
              <DialogDescription>
                &quot;{itemTitle}&quot; akan dihapus permanen dari katalog.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                Batal
              </Button>
              <Button variant="destructive" disabled={isPending} onClick={handleDelete}>
                {isPending ? "Menghapus..." : "Hapus"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
