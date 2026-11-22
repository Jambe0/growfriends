import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ItemForm } from "@/components/items/item-form";
import { getCategories, getItemById } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Ubah Barang",
};

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireAuthenticatedContext(`/items/${id}/edit`);

  const [item, categories] = await Promise.all([
    getItemById(supabase, id),
    getCategories(supabase),
  ]);

  if (!item || item.is_removed) {
    notFound();
  }

  if (item.owner_id !== user.id) {
    redirect(`/items/${id}`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="border-b border-[#D4DDD6] pb-3.5">
        <Link
          href={`/items/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D52] hover:text-[#1B2A21]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali ke Detail Barang
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[#1B2A21]">Ubah Data Barang</h1>
      </div>

      <ItemForm categories={categories} initialItem={item} />
    </div>
  );
}
