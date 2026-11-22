import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NeedForm } from "@/components/needs/need-form";
import { Alert } from "@/components/ui/alert";
import { getCategories } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Tulis Kebutuhan",
};

export default async function CreateNeedPage() {
  const { supabase, profile } = await requireAuthenticatedContext("/needs/create");
  const categories = await getCategories(supabase);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="border-b border-[#D4DDD6] pb-3.5">
        <Link
          href="/needs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D52] hover:text-[#1B2A21]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali ke Papan Kebutuhan
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[#1B2A21]">Tulis Kebutuhan Barang</h1>
      </div>

      {profile.is_suspended ? (
        <Alert variant="error">
          Akun Anda sedang ditangguhkan sehingga tidak dapat membuat catatan kebutuhan baru.
        </Alert>
      ) : categories.length === 0 ? (
        <Alert variant="warning">
          Kategori belum tersedia di database. Jalankan <code>supabase/seed.sql</code> terlebih dahulu.
        </Alert>
      ) : (
        <NeedForm categories={categories} />
      )}
    </div>
  );
}
