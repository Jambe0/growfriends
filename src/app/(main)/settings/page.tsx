import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { logoutAction } from "@/lib/actions/auth";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Pengaturan Akun",
};

export default async function SettingsPage() {
  const { profile } = await requireAuthenticatedContext("/settings");

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-[#D9E2DB] pb-4">
        <h1 className="text-2xl font-bold text-[#1E2E25]">Pengaturan</h1>
        <p className="mt-1 text-sm text-[#4E6156]">
          Kelola keamanan akun, kata sandi, dan sesi masuk Anda.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Keamanan & Sesi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D9E2DB] bg-[#FAFBF8] p-4 text-sm">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-[#4E6156]">Akun terdaftar</p>
              <p className="truncate font-semibold text-[#1E2E25]">{profile.university_email}</p>
            </div>
            <Badge variant={profile.role === "ADMIN" ? "borrowing" : "default"}>
              {profile.role === "ADMIN" ? "Administrator" : "Mahasiswa"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button variant="outline" asChild>
              <Link href="/reset-password">
                <KeyRound className="h-4 w-4 text-[#2B6244]" aria-hidden="true" />
                Ubah Kata Sandi
              </Link>
            </Button>

            <form action={logoutAction}>
              <Button
                type="submit"
                variant="ghost"
                className="text-[#A62218] hover:bg-[#FEF2F1] hover:text-[#A62218]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar dari Akun
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
