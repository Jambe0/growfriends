import type { Metadata } from "next";
import { Package } from "lucide-react";
import { ExploreFilters } from "@/components/items/explore-filters";
import { ItemCard } from "@/components/items/item-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SetupBanner } from "@/components/shared/setup-banner";
import { Alert } from "@/components/ui/alert";
import { getCategories, getItems, getPublicAvailableItems } from "@/lib/data/queries";
import { getAuthContext } from "@/lib/supabase/server";
import type { SharingMethod } from "@/types/database";

export const dynamic = "force-dynamic";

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
    buyout?: string;
    sort?: string;
  }>;
}) {
  const { configured, supabase, user } = await getAuthContext();
  const params = await searchParams;

  const q = params.q ?? "";
  const category = params.category ?? "";
  const method = (["DONATION", "BORROWING", "EXCHANGE"].includes(params.method ?? "")
    ? params.method
    : "") as SharingMethod | "";
  const condition = params.condition ?? "";
  const buyoutOnly = params.buyout === "1";
  const sort = params.sort === "oldest" ? "oldest" : "newest";

  const canUsePublicCache = !q.trim() && !user;

  const [categories, itemsRes] =
    configured && supabase
      ? await Promise.all([
          getCategories(supabase),
          canUsePublicCache
            ? getPublicAvailableItems(supabase, {
                category,
                method,
                condition,
                buyoutOnly,
                sort,
              })
            : getItems(supabase, {
                q,
                category,
                method,
                condition,
                buyoutOnly,
                status: user ? undefined : "AVAILABLE",
                sort,
              }),
        ])
      : [[], { items: [], error: null }];

  return (
    <div className="space-y-6">
      {!configured ? <SetupBanner /> : null}

      <div className="flex items-baseline justify-between gap-3 border-b border-[#D9E2DB] pb-3.5 sm:pb-4">
        <h1 className="text-xl font-bold text-[#1E2E25] sm:text-2xl">Katalog Barang</h1>
        <span className="shrink-0 text-xs font-medium text-[#4E6156]">
          {itemsRes.items.length} barang
        </span>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-6">
        <aside className="lg:sticky lg:top-20 lg:col-span-3">
          <ExploreFilters
            categories={categories}
            initialValues={{ q, category, method, condition, buyout: buyoutOnly, sort }}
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
              actionLabel={user ? "Tulis Kebutuhan" : "Masuk untuk Pasang Kebutuhan"}
              actionHref={user ? "/needs/create" : "/login?next=/needs/create"}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {itemsRes.items.map((item, index) => (
                <ItemCard key={item.id} item={item} priority={index < 4} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
