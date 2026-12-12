"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { resetPasswordAction } from "@/lib/actions/auth";
import { resetPasswordSchema } from "@/lib/validations/schemas";

type ResetValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm() {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  function onSubmit(values: ResetValues) {
    setFeedback(null);
    startTransition(async () => {
      const res = await resetPasswordAction(values);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error ?? "Gagal memperbarui kata sandi." });
        return;
      }
      setFeedback({ type: "success", text: res.message ?? "Kata sandi diperbarui." });
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1000);
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2E25]">Kata Sandi Baru</h1>
        <p className="mt-1 text-sm text-[#4E6156]">Minimal 8 karakter dengan huruf dan angka.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {feedback ? (
          <Alert variant={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </Alert>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="reset-password">Kata Sandi Baru</Label>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            placeholder="Min. 8 karakter"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs font-medium text-[#A62218]">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-confirm">Ulangi Kata Sandi Baru</Label>
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            placeholder="Ketik ulang kata sandi baru"
            aria-invalid={Boolean(errors.confirm_password)}
            {...register("confirm_password")}
          />
          {errors.confirm_password ? (
            <p className="text-xs font-medium text-[#A62218]">
              {errors.confirm_password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan Kata Sandi"}
        </Button>

        <p className="pt-2 text-center text-sm text-[#4E6156]">
          <Link href="/login" className="font-semibold text-[#2B6244] hover:underline">
            Kembali ke halaman masuk
          </Link>
        </p>
      </form>
    </div>
  );
}
