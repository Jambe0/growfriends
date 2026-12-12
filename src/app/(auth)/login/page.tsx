import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; setup?: string }>;
}) {
  const params = await searchParams;
  let initialNotice: string | undefined;
  if (params.error === "auth_callback_failed") {
    initialNotice = "Tautan verifikasi atau pemulihan tidak valid atau sudah kedaluwarsa. Silakan coba lagi.";
  } else if (params.error === "profile_missing") {
    initialNotice = "Profil akun belum siap. Silakan hubungi administrator atau daftar kembali.";
  } else if (params.setup === "missing") {
    initialNotice = "Hubungkan Supabase di .env.local untuk mengaktifkan fitur masuk dan halaman terlindungi.";
  } else if (params.next) {
    initialNotice =
      "Masuk atau daftar akun mahasiswa terlebih dahulu untuk melihat detail barang dan melanjutkan aktivitas.";
  }

  return <LoginForm nextPath={params.next} initialNotice={initialNotice} />;
}
