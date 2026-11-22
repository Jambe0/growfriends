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
import { registerAction } from "@/lib/actions/auth";
import { registerSchema } from "@/lib/validations/schemas";

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      nim: "",
      university_email: "",
      faculty: "",
      study_program: "",
      password: "",
      confirm_password: "",
    },
  });

  function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    setSuccessMessage(null);
    startTransition(async () => {
      const result = await registerAction(values);
      if (!result.success) {
        setServerError(result.error ?? "Pendaftaran gagal.");
        return;
      }
      setSuccessMessage(result.message ?? "Akun berhasil dibuat.");
      if (!result.data?.needsEmailVerification) {
        router.push("/home");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2E25]">Daftar Akun</h1>
        <p className="mt-1 text-sm text-[#4E6156]">Isi identitas mahasiswa Anda.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        {serverError ? <Alert variant="error">{serverError}</Alert> : null}
        {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

        <div className="space-y-1.5">
          <Label htmlFor="reg-full-name">Nama Lengkap</Label>
          <Input
            id="reg-full-name"
            autoComplete="name"
            placeholder="Nadya Putri Ramadhani"
            aria-invalid={Boolean(errors.full_name)}
            {...register("full_name")}
          />
          {errors.full_name ? (
            <p className="text-xs font-medium text-[#A62218]">{errors.full_name.message}</p>
          ) : null}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-nim">NIM</Label>
            <Input
              id="reg-nim"
              placeholder="2301040021"
              aria-invalid={Boolean(errors.nim)}
              {...register("nim")}
            />
            {errors.nim ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.nim.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Email Universitas</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="nadya@student.kampus.ac.id"
              aria-invalid={Boolean(errors.university_email)}
              {...register("university_email")}
            />
            {errors.university_email ? (
              <p className="text-xs font-medium text-[#A62218]">
                {errors.university_email.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-faculty">Fakultas</Label>
            <Input
              id="reg-faculty"
              placeholder="Fakultas Teknik"
              aria-invalid={Boolean(errors.faculty)}
              {...register("faculty")}
            />
            {errors.faculty ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.faculty.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-prodi">Program Studi</Label>
            <Input
              id="reg-prodi"
              placeholder="Teknik Elektro"
              aria-invalid={Boolean(errors.study_program)}
              {...register("study_program")}
            />
            {errors.study_program ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.study_program.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Kata Sandi</Label>
            <Input
              id="reg-password"
              type="password"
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
            <Label htmlFor="reg-confirm-password">Ulangi Kata Sandi</Label>
            <Input
              id="reg-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Ketik ulang kata sandi"
              aria-invalid={Boolean(errors.confirm_password)}
              {...register("confirm_password")}
            />
            {errors.confirm_password ? (
              <p className="text-xs font-medium text-[#A62218]">
                {errors.confirm_password.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="pt-1">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Mendaftar..." : "Buat Akun"}
          </Button>
        </div>

        <p className="pt-1 text-center text-sm text-[#4E6156]">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-[#2B6244] hover:underline">
            Masuk
          </Link>
        </p>
      </form>
    </div>
  );
}
