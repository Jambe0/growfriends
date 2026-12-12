"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Tag } from "lucide-react";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createBuyoutRequestAction,
  createItemRequestAction,
} from "@/lib/actions/requests";
import { formatRupiah, SHARING_METHOD_LABELS } from "@/lib/utils/format";
import {
  createBuyoutRequestSchema,
  createItemRequestSchema,
} from "@/lib/validations/schemas";
import type { ItemWithDetails } from "@/types/database";

type RequestFormValues = z.infer<typeof createItemRequestSchema>;
type BuyoutFormInput = z.input<typeof createBuyoutRequestSchema>;

interface ItemRequestPanelProps {
  item: ItemWithDetails;
  existingRequestId: string | null;
  isSuspended: boolean;
}

export function ItemRequestPanel({
  item,
  existingRequestId,
  isSuspended,
}: ItemRequestPanelProps) {
  const router = useRouter();
  const canBuyout = Boolean(item.allow_buyout && item.sharing_method !== "DONATION");
  const [mode, setMode] = useState<"STANDARD" | "BUYOUT">("STANDARD");
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const todayIso = new Date().toISOString().slice(0, 10);

  const standardForm = useForm<RequestFormValues>({
    resolver: zodResolver(createItemRequestSchema),
    defaultValues: {
      item_id: item.id,
      sharing_method: item.sharing_method,
      message: "",
      borrow_start_date: todayIso,
      borrow_end_date: "",
      exchange_item_title: "",
      exchange_item_description: "",
    },
  });

  const buyoutForm = useForm<BuyoutFormInput>({
    resolver: zodResolver(createBuyoutRequestSchema),
    defaultValues: {
      item_id: item.id,
      offered_price: item.buyout_reference_price ?? "",
      message: "",
    },
  });

  if (existingRequestId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Permintaanmu Sedang Aktif</CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href={`/requests/${existingRequestId}`}>Lihat Permintaan</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (item.status !== "AVAILABLE") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sedang Tidak Tersedia</CardTitle>
        </CardHeader>
        <CardContent>
          <Button variant="outline" asChild className="w-full">
            <Link href="/explore">Cari Barang Lain</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isSuspended) {
    return (
      <Alert variant="error">
        Akun sedang ditangguhkan dan tidak dapat mengajukan permintaan.
      </Alert>
    );
  }

  function onSubmitStandard(values: RequestFormValues) {
    setServerError(null);
    startTransition(async () => {
      const res = await createItemRequestAction(values);
      if (!res.success) {
        setServerError(res.error ?? "Gagal mengirim permintaan.");
        return;
      }
      router.push(res.data?.requestId ? `/requests/${res.data.requestId}` : "/activity");
      router.refresh();
    });
  }

  function onSubmitBuyout(values: BuyoutFormInput) {
    setServerError(null);
    startTransition(async () => {
      const res = await createBuyoutRequestAction(values);
      if (!res.success) {
        setServerError(res.error ?? "Gagal mengirim penawaran tawar beli.");
        return;
      }
      router.push(res.data?.requestId ? `/requests/${res.data.requestId}` : "/activity");
      router.refresh();
    });
  }

  const ctaLabel =
    item.sharing_method === "DONATION"
      ? "Minta Donasi"
      : item.sharing_method === "BORROWING"
        ? "Ajukan Pinjam"
        : "Ajukan Tukar";

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === "BUYOUT"
            ? "Ajukan Tawar Beli"
            : `Ajukan ${SHARING_METHOD_LABELS[item.sharing_method]}`}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {canBuyout ? (
          <div
            role="tablist"
            aria-label="Pilih jenis pengajuan"
            className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#D9E2DB] bg-[#FAFBF8] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "STANDARD"}
              onClick={() => {
                setServerError(null);
                setMode("STANDARD");
              }}
              className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "STANDARD"
                  ? "bg-[#2B6244] text-white"
                  : "text-[#4E6156] hover:text-[#1E2E25]"
              }`}
            >
              {SHARING_METHOD_LABELS[item.sharing_method]} Biasa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "BUYOUT"}
              onClick={() => {
                setServerError(null);
                setMode("BUYOUT");
              }}
              className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "BUYOUT"
                  ? "bg-[#B3531B] text-white"
                  : "text-[#4E6156] hover:text-[#1E2E25]"
              }`}
            >
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              Tawar Beli
            </button>
          </div>
        ) : null}

        {serverError ? <Alert variant="error">{serverError}</Alert> : null}

        {mode === "BUYOUT" && canBuyout ? (
          <form
            onSubmit={buyoutForm.handleSubmit(onSubmitBuyout)}
            className="space-y-4"
            noValidate
          >
            <input type="hidden" {...buyoutForm.register("item_id")} />

            <div className="space-y-1.5">
              <Label htmlFor="buyout-price">Penawaran Harga Awal (Rp)</Label>
              <Input
                id="buyout-price"
                type="number"
                min={1000}
                max={50000000}
                step={1000}
                placeholder="Contoh: 100000"
                {...buyoutForm.register("offered_price")}
              />
              {item.buyout_reference_price ? (
                <p className="text-xs text-[#4E6156]">
                  Patokan awal pemilik: <strong>{formatRupiah(item.buyout_reference_price)}</strong>. Kamu bebas menawar lebih rendah atau sesuai kecocokan.
                </p>
              ) : (
                <p className="text-xs text-[#4E6156]">
                  Pemilik dapat menyetujui, mengajukan harga balasan, atau menolak (maks. 5 putaran negosiasi).
                </p>
              )}
              {buyoutForm.formState.errors.offered_price ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {String(buyoutForm.formState.errors.offered_price.message)}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="buyout-message">Catatan untuk Pemilik</Label>
              <Textarea
                id="buyout-message"
                rows={3}
                placeholder="Halo, kebetulan saya butuh barang ini untuk jangka panjang. Apakah boleh saya beli di harga tersebut?"
                {...buyoutForm.register("message")}
              />
              {buyoutForm.formState.errors.message ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {buyoutForm.formState.errors.message.message}
                </p>
              ) : null}
            </div>

            <p className="text-[11px] text-[#4E6156]">
              Pembayaran dilakukan langsung saat serah terima di kampus setelah harga disepakati kedua pihak.
            </p>

            <Button type="submit" variant="warm" className="w-full" disabled={isPending}>
              {isPending ? "Mengirim penawaran..." : "Kirim Penawaran Beli"}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={standardForm.handleSubmit(onSubmitStandard)}
            className="space-y-4"
            noValidate
          >
            <input type="hidden" {...standardForm.register("item_id")} />
            <input type="hidden" {...standardForm.register("sharing_method")} />

            {item.sharing_method === "BORROWING" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="req-borrow-start">Mulai Pinjam</Label>
                  <Input
                    id="req-borrow-start"
                    type="date"
                    min={todayIso}
                    {...standardForm.register("borrow_start_date")}
                  />
                  {standardForm.formState.errors.borrow_start_date ? (
                    <p className="text-xs font-medium text-[#A62218]">
                      {standardForm.formState.errors.borrow_start_date.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="req-borrow-end">Tanggal Kembali</Label>
                  <Input
                    id="req-borrow-end"
                    type="date"
                    min={todayIso}
                    {...standardForm.register("borrow_end_date")}
                  />
                  {standardForm.formState.errors.borrow_end_date ? (
                    <p className="text-xs font-medium text-[#A62218]">
                      {standardForm.formState.errors.borrow_end_date.message}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {item.sharing_method === "EXCHANGE" ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="req-exchange-title">Barang yang Kamu Tawarkan</Label>
                  <Input
                    id="req-exchange-title"
                    placeholder="Buku Struktur Data"
                    {...standardForm.register("exchange_item_title")}
                  />
                  {standardForm.formState.errors.exchange_item_title ? (
                    <p className="text-xs font-medium text-[#A62218]">
                      {standardForm.formState.errors.exchange_item_title.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="req-exchange-desc">Kondisi Barang Tawaran</Label>
                  <Textarea
                    id="req-exchange-desc"
                    rows={3}
                    placeholder="Tuliskan kondisi dan kelengkapan barangmu..."
                    {...standardForm.register("exchange_item_description")}
                  />
                  {standardForm.formState.errors.exchange_item_description ? (
                    <p className="text-xs font-medium text-[#A62218]">
                      {standardForm.formState.errors.exchange_item_description.message}
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="req-message">Pesan untuk Pemilik</Label>
              <Textarea
                id="req-message"
                rows={3}
                placeholder="Halo, boleh pinjam untuk praktikum minggu ini? Kita bisa ketemu di perpustakaan."
                {...standardForm.register("message")}
              />
              {standardForm.formState.errors.message ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {standardForm.formState.errors.message.message}
                </p>
              ) : null}
            </div>

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Mengirim..." : ctaLabel}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
