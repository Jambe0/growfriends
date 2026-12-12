"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordAction } from "@/lib/actions/auth";
import { forgotPasswordSchema } from "@/lib/validations/schemas";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  function onSubmit(values: ForgotValues) {
    setFeedback(null);
    startTransition(async () => {
      const res = await forgotPasswordAction(values);
      setFeedback({
        type: res.success ? "success" : "error",
        text: res.success
          ? res.message ?? "Tautan pemulihan telah dikirim."
          : res.error ?? "Gagal mengirim tautan pemulihan.",
      });
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2E25]">Lupa Kata Sandi</h1>
        <p className="mt-1 text-sm text-[#4E6156]">
          Masukkan email akun Anda untuk menerima tautan pemulihan.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {feedback ? (
          <Alert variant={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </Alert>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">Email</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="NIM@student.uinsgd.ac.id"
            aria-describedby="forgot-email-hint"
            {...register("university_email")}
          />
          <p id="forgot-email-hint" className="text-xs text-[#4E6156]">
            Gunakan email student UIN (NIM@student.uinsgd.ac.id) atau email biasa yang terdaftar.
          </p>
          {errors.university_email ? (
            <p className="text-xs font-medium text-[#A62218]">
              {errors.university_email.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Mengirim..." : "Kirim Tautan Pemulihan"}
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
