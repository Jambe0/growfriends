import type { Metadata } from "next";
import Link from "next/link";
import { HandHelping, Package, Search } from "lucide-react";
import { ItemCard } from "@/components/items/item-card";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ItemConditionBadge,
  NeedStatusBadge,
  SharingMethodBadge,
} from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getCategories,
  getItems,
  getNeeds,
  getRecommendedItems,
} from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import { formatRelativeTimeID } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Beranda",
};

export default async function HomePage() {
  const { supabase, user, profile } = await requireAuthenticatedContext("/home");

  const [categories, recentRes, recommendedItems, latestNeedsRes] = await Promise.all([
    getCategories(supabase),
    getItems(supabase, { status: "AVAILABLE", sort: "newest", limit: 6 }),
    getRecommendedItems(supabase, user.id, profile.faculty, 4),
    getNeeds(supabase, { status: "OPEN", limit: 5 }),
  ]);

  const firstName = profile.full_name.split(" ")[0];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#D9E2DB] bg-white p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-medium text-[#4E6156]">
              {profile.faculty} &middot; {profile.study_program}
            </p>
            <h1 className="mt-0.5 text-xl font-bold text-[#1E2E25] sm:text-2xl">
              Halo, {firstName}
            </h1>
          </div>

          <form action="/explore" method="GET" className="flex w-full gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-72">
              <Label htmlFor="home-search-input" className="sr-only">
                Cari barang di katalog
              </Label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6E7E74]"
                aria-hidden="true"
              />
              <Input
                id="home-search-input"
                name="q"
                placeholder="Cari buku, kalkulator, jas lab..."
                className="min-h-10 pl-9 text-sm"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" className="min-h-10">
              Cari
            </Button>
          </form>
        </div>

        {categories.length > 0 ? (
          <div className="mt-4 flex items-center gap-2 overflow-x-auto border-t border-[#E6ECE7] pt-3.5 pb-1">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/explore?category=${encodeURIComponent(cat.slug)}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D9E2DB] bg-[#F7F8F5] px-3 py-1.5 text-xs font-medium text-[#1E2E25] transition-colors hover:border-[#2B6244] hover:bg-[#E6F0E8]"
              >
                <CategoryIcon iconName={cat.icon_name} className="h-3.5 w-3.5 text-[#2B6244]" />
                {cat.name}
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <section aria-labelledby="heading-recent-items">
            <div className="flex items-baseline justify-between border-b border-[#D9E2DB] pb-2.5">
              <h2 id="heading-recent-items" className="text-lg font-bold text-[#1E2E25]">
                Barang Terbaru
              </h2>
              <Link href="/explore" className="text-xs font-semibold text-[#2B6244] hover:underline">
                Lihat semua
              </Link>
            </div>

            <div className="mt-4">
              {recentRes.items.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {recentRes.items.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Package}
                  title="Belum ada barang di katalog"
                  description="Mulai berbagi dengan mengunggah barang layak pakai pertama Anda."
                  actionLabel="Pasang Barang"
                  actionHref="/items/create"
                />
              )}
            </div>
          </section>

          {recommendedItems.length > 0 ? (
            <section aria-labelledby="heading-recommended">
              <div className="flex items-baseline justify-between border-b border-[#D9E2DB] pb-2.5">
                <h2 id="heading-recommended" className="text-lg font-bold text-[#1E2E25]">
                  Rekomendasi di Sekitar Fakultasmu
                </h2>
                <span className="text-xs text-[#4E6156]">{profile.faculty}</span>
              </div>

              <div className="mt-3 divide-y divide-[#D9E2DB] overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
                {recommendedItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/items/${item.id}`}
                    className="flex flex-col justify-between gap-2 p-4 transition-colors hover:bg-[#F7F8F5] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SharingMethodBadge method={item.sharing_method} />
                        <ItemConditionBadge condition={item.condition} />
                        <span className="text-xs text-[#4E6156]">{item.category?.name}</span>
                      </div>
                      <p className="truncate text-sm font-bold text-[#1E2E25]">{item.title}</p>
                      <p className="text-xs text-[#4E6156]">
                        {item.owner?.full_name} &middot; {item.owner?.faculty}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#2B6244]">
                      Lihat Detail
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside
          aria-labelledby="heading-latest-needs"
          className="rounded-xl border border-[#D9E2DB] bg-white lg:col-span-4"
        >
          <div className="flex items-center justify-between border-b border-[#E6ECE7] bg-[#FAFBF8] px-4 py-3.5">
            <h2 id="heading-latest-needs" className="text-base font-bold text-[#1E2E25]">
              Papan Kebutuhan
            </h2>
            <Link href="/needs" className="text-xs font-semibold text-[#2B6244] hover:underline">
              Semua
            </Link>
          </div>

          {latestNeedsRes.needs.length > 0 ? (
            <div className="divide-y divide-[#E6ECE7]">
              {latestNeedsRes.needs.map((need) => (
                <Link
                  key={need.id}
                  href={`/needs?selected=${need.id}`}
                  className="block p-4 transition-colors hover:bg-[#FDF4EC]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <SharingMethodBadge method={need.preferred_method} />
                      <NeedStatusBadge status={need.status} />
                    </div>
                    <span className="text-xs text-[#4E6156]">
                      {formatRelativeTimeID(need.created_at)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#1E2E25]">{need.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4E6156]">
                    {need.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="truncate text-[#4E6156]">
                      {need.owner?.full_name ?? "Mahasiswa"}
                    </span>
                    <span className="shrink-0 font-semibold text-[#B3531B]">Bantu Teman</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                icon={HandHelping}
                title="Belum ada kebutuhan terbuka"
                description="Sedang mencari perlengkapan kuliah? Tulis di papan kebutuhan."
                actionLabel="Tulis Kebutuhan"
                actionHref="/needs/create"
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
