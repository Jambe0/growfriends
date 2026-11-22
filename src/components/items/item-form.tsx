"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Textarea } from "@/components/ui/textarea";
import { createItemAction, updateItemAction } from "@/lib/actions/items";
import {
  ITEM_CONDITION_LABELS,
  SHARING_METHOD_DESCRIPTIONS,
  SHARING_METHOD_LABELS,
} from "@/lib/utils/format";
import { itemFormSchema } from "@/lib/validations/schemas";
import type { Category, ItemWithDetails, SharingMethod } from "@/types/database";
import { ImageUploader, type UploadedImageValue } from "./image-uploader";

type ItemFormInput = z.input<typeof itemFormSchema>;

interface ItemFormProps {
  categories: Category[];
  initialItem?: ItemWithDetails;
}

const SHARING_METHODS: SharingMethod[] = ["DONATION", "BORROWING", "EXCHANGE"];

export function ItemForm({ categories, initialItem }: ItemFormProps) {
  const router = useRouter();
  const isEdit = Boolean(initialItem);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ItemFormInput>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: {
      title: initialItem?.title ?? "",
      description: initialItem?.description ?? "",
      category_id: initialItem?.category_id ?? categories[0]?.id ?? "",
      condition: initialItem?.condition ?? "GOOD",
      sharing_method: initialItem?.sharing_method ?? "DONATION",
      status:
        initialItem?.status === "UNAVAILABLE" ? "UNAVAILABLE" : "AVAILABLE",
      location_note: initialItem?.location_note ?? "",
      borrow_max_days: initialItem?.borrow_max_days ?? "",
      exchange_preference: initialItem?.exchange_preference ?? "",
      images:
        initialItem?.images.map((img) => ({
          storage_path: img.storage_path,
          public_url: img.public_url,
        })) ?? [],
    },
  });

  const selectedMethod = useWatch({ control, name: "sharing_method" });
  const watchedImages = useWatch({ control, name: "images" });
  const images = (watchedImages ?? []) as UploadedImageValue[];

  function onSubmit(values: ItemFormInput) {
    setServerError(null);
    startTransition(async () => {
      const result =
        isEdit && initialItem
          ? await updateItemAction(initialItem.id, values)
          : await createItemAction(values);

      if (!result.success) {
        setServerError(result.error ?? "Gagal menyimpan barang.");
        return;
      }

      const targetId = result.data?.id ?? initialItem?.id;
      router.push(targetId ? `/items/${targetId}` : "/explore");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {serverError ? <Alert variant="error">{serverError}</Alert> : null}

          <div className="space-y-2">
            <Label htmlFor="item-images-input">Foto Barang</Label>
            <ImageUploader
              value={images}
              onChange={(nextImages) =>
                setValue("images", nextImages, { shouldValidate: true })
              }
            />
            {errors.images ? (
              <p className="text-xs font-medium text-[#A62218]">
                {String(errors.images.message ?? "Periksa lampiran foto.")}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-title">Nama Barang</Label>
            <Input
              id="item-title"
              placeholder="Kalkulator Scientific Casio FX-991EX"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="item-category">Kategori</Label>
              <SelectField id="item-category" {...register("category_id")}>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </SelectField>
              {errors.category_id ? (
                <p className="text-xs font-medium text-[#A62218]">{errors.category_id.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="item-condition">Kondisi</Label>
              <SelectField id="item-condition" {...register("condition")}>
                {(Object.keys(ITEM_CONDITION_LABELS) as Array<keyof typeof ITEM_CONDITION_LABELS>).map(
                  (key) => (
                    <option key={key} value={key}>
                      {ITEM_CONDITION_LABELS[key]}
                    </option>
                  ),
                )}
              </SelectField>
              {errors.condition ? (
                <p className="text-xs font-medium text-[#A62218]">{errors.condition.message}</p>
              ) : null}
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#1E2E25]">Cara Berbagi</legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {SHARING_METHODS.map((method) => {
                const active = selectedMethod === method;
                return (
                  <label
                    key={method}
                    className={`flex flex-col gap-1 rounded-lg border p-3.5 transition-colors ${
                      active
                        ? "border-[#2B6244] bg-[#E6F0E8]/70"
                        : "border-[#D9E2DB] bg-white hover:bg-[#FAFBF8]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        value={method}
                        className="h-4 w-4 accent-[#2B6244]"
                        {...register("sharing_method")}
                      />
                      <span className="text-sm font-bold text-[#1E2E25]">
                        {SHARING_METHOD_LABELS[method]}
                      </span>
                    </span>
                    <span className="text-xs text-[#4E6156]">
                      {SHARING_METHOD_DESCRIPTIONS[method]}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {selectedMethod === "BORROWING" ? (
            <div className="space-y-1.5 rounded-lg border border-[#BDD0E8] bg-[#ECF3FB]/60 p-4">
              <Label htmlFor="item-borrow-days">Batas Pinjam (hari, opsional)</Label>
              <Input
                id="item-borrow-days"
                type="number"
                min={1}
                max={180}
                placeholder="7"
                {...register("borrow_max_days")}
              />
              {errors.borrow_max_days ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {String(errors.borrow_max_days.message)}
                </p>
              ) : null}
            </div>
          ) : null}

          {selectedMethod === "EXCHANGE" ? (
            <div className="space-y-1.5 rounded-lg border border-[#EBCDB6] bg-[#FDF4EC] p-4">
              <Label htmlFor="item-exchange-pref">Barang Tukar yang Diinginkan (opsional)</Label>
              <Input
                id="item-exchange-pref"
                placeholder="Buku Algoritma atau lampu belajar"
                {...register("exchange_preference")}
              />
              {errors.exchange_preference ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {errors.exchange_preference.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="item-description">Keterangan Barang</Label>
            <Textarea
              id="item-description"
              rows={4}
              placeholder="Tuliskan kondisi dan kelengkapan barang..."
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="item-location">Titik Temu di Kampus (opsional)</Label>
              <Input
                id="item-location"
                placeholder="Perpustakaan Pusat / Kantin Teknik"
                {...register("location_note")}
              />
              {errors.location_note ? (
                <p className="text-xs font-medium text-[#A62218]">{errors.location_note.message}</p>
              ) : null}
            </div>

            {isEdit && initialItem?.status !== "PENDING" ? (
              <div className="space-y-1.5">
                <Label htmlFor="item-status">Ketersediaan</Label>
                <SelectField id="item-status" {...register("status")}>
                  <option value="AVAILABLE">Tersedia</option>
                  <option value="UNAVAILABLE">Tidak Tersedia</option>
                </SelectField>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#E6ECE7] pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : isEdit ? "Simpan" : "Pasang Barang"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
