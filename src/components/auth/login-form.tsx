"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { loginAction } from "@/lib/actions/auth";
import { loginSchema } from "@/lib/validations/schemas";

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm({
  nextPath,
  initialNotice,
}: {
  nextPath?: string;
  initialNotice?: string;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      university_email: "",
      password: "",
    },
  });

  function onSubmit(values: LoginFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await loginAction(values);
      if (!result.success) {
        setServerError(result.error ?? "Gagal masuk.");
        return;
      }
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/";
      router.push(safeNext);
      router.refresh();
    });
  }

  const registerHref =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? `/register?next=${encodeURIComponent(nextPath)}`
      : "/register";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2E25]">Masuk</h1>
        <p className="mt-1 text-sm text-[#4E6156]">
          Gunakan akun GrowFriends Anda. Diutamakan untuk mahasiswa UIN.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {initialNotice ? <Alert variant="info">{initialNotice}</Alert> : null}
        {serverError ? <Alert variant="error">{serverError}</Alert> : null}

        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="NIM@student.uinsgd.ac.id"
            aria-describedby="login-email-hint"
            aria-invalid={Boolean(errors.university_email)}
            {...register("university_email")}
          />
          <p id="login-email-hint" className="text-xs text-[#4E6156]">
            Diutamakan email student UIN (NIM@student.uinsgd.ac.id), namun email biasa tetap diperbolehkan.
          </p>
          {errors.university_email ? (
            <p className="text-xs font-medium text-[#A62218]">{errors.university_email.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="login-password">Kata Sandi</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#2B6244] hover:underline"
            >
              Lupa kata sandi?
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs font-medium text-[#A62218]">{errors.password.message}</p>
          ) : null}
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Memproses..." : "Masuk"}
        </Button>

        <p className="pt-2 text-center text-sm text-[#4E6156]">
          Belum punya akun?{" "}
          <Link href={registerHref} className="font-semibold text-[#2B6244] hover:underline">
            Daftar
          </Link>
        </p>
      </form>
    </div>
  );
}
