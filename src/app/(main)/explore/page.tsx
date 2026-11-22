import type { Metadata } from "next";
import { Package } from "lucide-react";
import { ExploreFilters } from "@/components/items/explore-filters";
import { ItemCard } from "@/components/items/item-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert } from "@/components/ui/alert";
import { getCategories, getItems } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import type { SharingMethod } from "@/types/database";

export const metadata: Metadata = {
  title: "Katalog Barang",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    method?: string;
    condition?: string;
    sort?: string;
  }>;
}) {
  const { supabase } = await requireAuthenticatedContext("/explore");
  const params = await searchParams;

  const q = params.q ?? "";
  const category = params.category ?? "";
  const method = (["DONATION", "BORROWING", "EXCHANGE"].includes(params.method ?? "")
    ? params.method
    : "") as SharingMethod | "";
  const condition = params.condition ?? "";
  const sort = params.sort === "oldest" ? "oldest" : "newest";

  const [categories, itemsRes] = await Promise.all([
    getCategories(supabase),
    getItems(supabase, { q, category, method, condition, sort }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D9E2DB] pb-4">
        <h1 className="text-2xl font-bold text-[#1E2E25]">Katalog Barang</h1>
        <span className="text-xs font-medium text-[#4E6156]">
          {itemsRes.items.length} barang tersedia
        </span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <aside className="lg:sticky lg:top-20 lg:col-span-3">
          <ExploreFilters
            categories={categories}
            initialValues={{ q, category, method, condition, sort }}
          />
        </aside>

        <div className="space-y-4 lg:col-span-9">
          {itemsRes.error ? (
            <Alert variant="error" title="Gagal memuat katalog">
              {itemsRes.error}
            </Alert>
          ) : null}

          {!itemsRes.error && itemsRes.items.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Belum ada barang yang sesuai filter"
              description="Ubah filter pencarian di samping atau tulis kebutuhan Anda di Papan Kebutuhan."
              actionLabel="Tulis Kebutuhan"
              actionHref="/needs/create"
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {itemsRes.items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
