import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NeedForm } from "@/components/needs/need-form";
import { getCategories, getNeedById } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Ubah Kebutuhan",
};

export default async function EditNeedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireAuthenticatedContext(`/needs/${id}/edit`);

  const [need, categories] = await Promise.all([
    getNeedById(supabase, id),
    getCategories(supabase),
  ]);

  if (!need) notFound();
  if (need.owner_id !== user.id) redirect("/needs");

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
        <h1 className="mt-2 text-2xl font-bold text-[#1B2A21]">Ubah Catatan Kebutuhan</h1>
      </div>
      <NeedForm categories={categories} initialNeed={need} />
    </div>
  );
}
