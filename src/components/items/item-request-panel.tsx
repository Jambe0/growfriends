"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createItemRequestAction } from "@/lib/actions/requests";
import { SHARING_METHOD_LABELS } from "@/lib/utils/format";
import { createItemRequestSchema } from "@/lib/validations/schemas";
import type { ItemWithDetails } from "@/types/database";

type RequestFormValues = z.infer<typeof createItemRequestSchema>;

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
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const todayIso = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RequestFormValues>({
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

  function onSubmit(values: RequestFormValues) {
    setServerError(null);
    startTransition(async () => {
      const res = await createItemRequestAction(values);
      if (!res.success) {
        setServerError(res.error ?? "Gagal mengirim permintaan.");
        return;
      }
      if (res.data?.requestId) {
        router.push(`/requests/${res.data.requestId}`);
      } else {
        router.push("/activity");
      }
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
        <CardTitle>Ajukan {SHARING_METHOD_LABELS[item.sharing_method]}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError ? <Alert variant="error">{serverError}</Alert> : null}

          <input type="hidden" {...register("item_id")} />
          <input type="hidden" {...register("sharing_method")} />

          {item.sharing_method === "BORROWING" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="req-borrow-start">Mulai Pinjam</Label>
                <Input
                  id="req-borrow-start"
                  type="date"
                  min={todayIso}
                  {...register("borrow_start_date")}
                />
                {errors.borrow_start_date ? (
                  <p className="text-xs font-medium text-[#A62218]">
                    {errors.borrow_start_date.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="req-borrow-end">Tanggal Kembali</Label>
                <Input
                  id="req-borrow-end"
                  type="date"
                  min={todayIso}
                  {...register("borrow_end_date")}
                />
                {errors.borrow_end_date ? (
                  <p className="text-xs font-medium text-[#A62218]">
                    {errors.borrow_end_date.message}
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
                  {...register("exchange_item_title")}
                />
                {errors.exchange_item_title ? (
                  <p className="text-xs font-medium text-[#A62218]">
                    {errors.exchange_item_title.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="req-exchange-desc">Kondisi Barang Tawaran</Label>
                <Textarea
                  id="req-exchange-desc"
                  rows={3}
                  placeholder="Tuliskan kondisi dan kelengkapan barangmu..."
                  {...register("exchange_item_description")}
                />
                {errors.exchange_item_description ? (
                  <p className="text-xs font-medium text-[#A62218]">
                    {errors.exchange_item_description.message}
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
              {...register("message")}
            />
            {errors.message ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.message.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Mengirim..." : ctaLabel}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
