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
import { createNeedAction, updateNeedAction } from "@/lib/actions/needs";
import { SHARING_METHOD_DESCRIPTIONS, SHARING_METHOD_LABELS } from "@/lib/utils/format";
import { needFormSchema } from "@/lib/validations/schemas";
import type { Category, NeedWithDetails, SharingMethod } from "@/types/database";

type NeedFormValues = z.infer<typeof needFormSchema>;
const METHODS: SharingMethod[] = ["DONATION", "BORROWING", "EXCHANGE"];

export function NeedForm({
  categories,
  initialNeed,
}: {
  categories: Category[];
  initialNeed?: NeedWithDetails;
}) {
  const router = useRouter();
  const isEdit = Boolean(initialNeed);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NeedFormValues>({
    resolver: zodResolver(needFormSchema),
    defaultValues: {
      title: initialNeed?.title ?? "",
      description: initialNeed?.description ?? "",
      category_id: initialNeed?.category_id ?? categories[0]?.id ?? "",
      preferred_method: initialNeed?.preferred_method ?? "BORROWING",
      status: initialNeed?.status ?? "OPEN",
    },
  });

  const selectedMethod = useWatch({ control, name: "preferred_method" });

  function onSubmit(values: NeedFormValues) {
    setServerError(null);
    startTransition(async () => {
      const res =
        isEdit && initialNeed
          ? await updateNeedAction(initialNeed.id, values)
          : await createNeedAction(values);

      if (!res.success) {
        setServerError(res.error ?? "Gagal menyimpan kebutuhan.");
        return;
      }

      router.push("/needs");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {serverError ? <Alert variant="error">{serverError}</Alert> : null}

          <div className="space-y-1.5">
            <Label htmlFor="need-title">Barang yang Dicari</Label>
            <Input
              id="need-title"
              placeholder="Dibutuhkan: Kalkulator Scientific"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="need-category">Kategori</Label>
              <SelectField id="need-category" {...register("category_id")}>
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

            {isEdit ? (
              <div className="space-y-1.5">
                <Label htmlFor="need-status">Status</Label>
                <SelectField id="need-status" {...register("status")}>
                  <option value="OPEN">Dicari</option>
                  <option value="FULFILLED">Terpenuhi</option>
                  <option value="CLOSED">Ditutup</option>
                </SelectField>
              </div>
            ) : null}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#1E2E25]">Metode yang Diharapkan</legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {METHODS.map((method) => {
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
                        {...register("preferred_method")}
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

          <div className="space-y-1.5">
            <Label htmlFor="need-description">Keterangan</Label>
            <Textarea
              id="need-description"
              rows={4}
              placeholder="Butuh kalkulator scientific untuk praktikum fisika hari Kamis..."
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#E6ECE7] pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Batal
            </Button>
            <Button type="submit" variant="warm" disabled={isPending}>
              {isPending ? "Menyimpan..." : isEdit ? "Simpan" : "Pasang Kebutuhan"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
