import type { Metadata } from "next";
import Link from "next/link";
import { HandHelping, LayoutGrid, Package, Search } from "lucide-react";
import { ItemCard } from "@/components/items/item-card";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { SetupBanner } from "@/components/shared/setup-banner";
import { SharingMethodBadge } from "@/components/shared/status-badges";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deriveRecommendedItems,
  getCategories,
  getPublicAvailableItems,
  getPublicOpenNeeds,
} from "@/lib/data/queries";
import { getAuthContext } from "@/lib/supabase/server";
import { cn } from "@/lib/utils/cn";
import {
  formatRelativeTimeID,
  formatRupiah,
  SHARING_METHOD_LABELS,
} from "@/lib/utils/format";
import type { SharingMethod } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GrowFriends | Katalog Berbagi Mahasiswa",
};

const QUICK_TABS = [
  { key: "all", label: "Semua", href: "/" },
  { key: "BORROWING", label: "Pinjam", href: "/?method=BORROWING" },
  { key: "DONATION", label: "Donasi", href: "/?method=DONATION" },
  { key: "EXCHANGE", label: "Tukar", href: "/?method=EXCHANGE" },
  { key: "buyout", label: "Tawar Beli", href: "/?buyout=1" },
] as const;

export default async function StorefrontHomePage({
  searchParams,
}: {
  searchParams: Promise<{ method?: string; buyout?: string }>;
}) {
  const { configured, supabase, user, profile } = await getAuthContext();
  const params = await searchParams;

  const activeMethod = (["DONATION", "BORROWING", "EXCHANGE"].includes(params.method ?? "")
    ? params.method
    : "") as SharingMethod | "";
  const buyoutOnly = params.buyout === "1" && activeMethod !== "DONATION";
  const activeTabKey = buyoutOnly ? "buyout" : activeMethod || "all";
  const wantsRecommendations = Boolean(user && profile && activeTabKey === "all");

  const [categories, recentPoolRes, latestNeedsRes] =
    configured && supabase
      ? await Promise.all([
          getCategories(supabase),
          getPublicAvailableItems(supabase, {
            method: activeMethod,
            buyoutOnly,
            sort: "newest",
            limit: wantsRecommendations ? 18 : 9,
          }),
          getPublicOpenNeeds(supabase, 4),
        ])
      : [[], { items: [], error: null }, { needs: [], error: null }];

  const recentRes = {
    items: recentPoolRes.items.slice(0, 9),
    error: recentPoolRes.error,
  };
  const recommendedItems =
    wantsRecommendations && user && profile
      ? deriveRecommendedItems(recentPoolRes.items, user.id, profile.faculty, 4)
      : [];

  const firstName = profile?.full_name.split(" ")[0];
  const sectionHeading =
    activeTabKey === "BORROWING"
      ? "Barang untuk Dipinjam"
      : activeTabKey === "DONATION"
        ? "Barang Donasi Gratis"
        : activeTabKey === "EXCHANGE"
          ? "Barang untuk Ditukar"
          : activeTabKey === "buyout"
            ? "Barang yang Bisa Ditawar Beli"
            : "Barang Tersedia Terbaru";

  const exploreAllHref = buyoutOnly
    ? "/explore?buyout=1"
    : activeMethod
      ? `/explore?method=${activeMethod}`
      : "/explore";

  return (
    <div className="space-y-8 sm:space-y-12">
      {!configured ? <SetupBanner /> : null}

      <section className="space-y-4 border-b border-[#D9E2DB] pb-4 sm:space-y-5 sm:pb-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-1">
            {profile ? (
              <>
                <p className="text-xs font-medium text-[#4E6156]">
                  {profile.faculty} &middot; {profile.study_program}
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-[#1E2E25] sm:text-3xl">
                  Halo, {firstName}
                </h1>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-[#1E2E25] sm:text-3xl">
                  Katalog Kampus
                </h1>
                <p className="max-w-xl text-sm text-[#4E6156]">
                  Lihat barang yang sedang dibagikan teman sekampus. Masuk saat ingin membuka detail atau mengajukan barang.
                </p>
              </>
            )}
          </div>

          <form action="/explore" method="GET" className="flex w-full gap-2 md:w-auto">
            <div className="relative min-w-0 flex-1 md:w-72">
              <Label htmlFor="home-search-input" className="sr-only">
                Cari barang di katalog
              </Label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4E6156]"
                aria-hidden="true"
              />
              <Input
                id="home-search-input"
                name="q"
                placeholder="Cari buku, kalkulator, jas lab..."
                className="bg-white pl-10"
              />
            </div>
            <Button type="submit" variant="secondary" className="px-3.5 sm:px-4">
              Cari
            </Button>
          </form>
        </div>

        <div className="flex items-center justify-between gap-3">
          <nav
            aria-label="Filter cepat metode berbagi"
            className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0"
          >
            {QUICK_TABS.map((tab) => {
              const isActive = activeTabKey === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-8 shrink-0 items-center rounded-lg px-2.5 text-xs font-semibold transition-colors sm:min-h-10 sm:px-3.5 sm:text-sm",
                    isActive
                      ? "bg-[#2B6244] text-white"
                      : "text-[#4E6156] hover:bg-[#E6F0E8]/70 hover:text-[#1E2E25]",
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/explore"
            className="hidden min-h-11 shrink-0 items-center text-sm font-semibold text-[#2B6244] hover:underline sm:inline-flex"
          >
            Filter lengkap
          </Link>
        </div>
      </section>

      <section aria-labelledby="heading-recent-items" className="space-y-4 sm:space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="heading-recent-items" className="text-lg font-bold text-[#1E2E25] sm:text-xl">
            {sectionHeading}
          </h2>
          <Link
            href={exploreAllHref}
            className="shrink-0 text-sm font-semibold text-[#2B6244] hover:underline"
          >
            Lihat semua
          </Link>
        </div>

        {recentRes.error ? (
          <Alert variant="error" title="Gagal memuat katalog">
            {recentRes.error}
          </Alert>
        ) : recentRes.items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {recentRes.items.map((item, index) => (
              <ItemCard key={item.id} item={item} priority={index < 4} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Package}
            title="Belum ada barang pada kategori ini"
            description={
              activeTabKey !== "all"
                ? "Coba lihat semua metode berbagi atau gunakan pencarian di halaman katalog."
                : user
                  ? "Jadilah yang pertama memasang barang layak pakai untuk teman sekampus."
                  : "Belum ada barang publik yang tersedia saat ini."
            }
            actionLabel={
              activeTabKey !== "all"
                ? "Lihat Semua Barang"
                : user
                  ? "Pasang Barang"
                  : "Masuk untuk Berbagi"
            }
            actionHref={activeTabKey !== "all" ? "/" : user ? "/items/create" : "/login"}
          />
        )}
      </section>

      <section aria-labelledby="heading-latest-needs" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 id="heading-latest-needs" className="text-lg font-bold text-[#1E2E25] sm:text-xl">
              Papan Kebutuhan
            </h2>
            <p className="mt-0.5 text-sm text-[#4E6156]">
              Barang yang sedang dicari teman sekampus hari ini.
            </p>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <Link
                href="/needs/create"
                className="text-sm font-semibold text-[#B3531B] hover:underline"
              >
                Tulis kebutuhan
              </Link>
            ) : null}
            <Link href="/needs" className="text-sm font-semibold text-[#2B6244] hover:underline">
              {user ? "Lihat semua" : "Masuk & lihat semua"}
            </Link>
          </div>
        </div>

        {latestNeedsRes.error ? (
          <Alert variant="error" title="Gagal memuat papan kebutuhan">
            {latestNeedsRes.error}
          </Alert>
        ) : latestNeedsRes.needs.length > 0 ? (
          <div className="divide-y divide-[#E6ECE7] overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
            {latestNeedsRes.needs.map((need) => (
              <Link
                key={need.id}
                href={`/needs?selected=${need.id}`}
                className="flex flex-col justify-between gap-2.5 px-4 py-3.5 transition-colors hover:bg-[#FAFBF8] sm:flex-row sm:items-center sm:gap-3 sm:px-5 sm:py-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SharingMethodBadge method={need.preferred_method} />
                    <h3 className="line-clamp-2 text-sm font-bold text-[#1E2E25] sm:truncate sm:text-base">
                      {need.title}
                    </h3>
                  </div>
                  <p className="line-clamp-1 text-sm text-[#4E6156]">{need.description}</p>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 text-xs sm:justify-end">
                  <span className="text-[#4E6156]">
                    {need.owner?.full_name ?? "Mahasiswa"} &middot;{" "}
                    {formatRelativeTimeID(need.created_at)}
                  </span>
                  <span className="font-semibold text-[#B3531B]">Bantu</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={HandHelping}
            title="Belum ada kebutuhan terbuka"
            description="Sedang mencari perlengkapan kuliah atau kos? Tulis agar teman sekampus bisa membantu."
            actionLabel={user ? "Tulis Kebutuhan" : "Masuk untuk Menulis"}
            actionHref={user ? "/needs/create" : "/login?next=/needs/create"}
          />
        )}
      </section>

      {recommendedItems.length > 0 && profile ? (
        <section
          aria-labelledby="heading-recommended"
          className="space-y-2.5 border-t border-[#D9E2DB] pt-6"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="heading-recommended" className="text-xs font-semibold text-[#4E6156]">
              Sekitar fakultasmu
            </h2>
            <span className="truncate text-xs text-[#6E7E74]">{profile.faculty}</span>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">
            {recommendedItems.map((item) => (
              <Link
                key={item.id}
                href={`/items/${item.id}`}
                className="group flex items-center justify-between gap-3 border-b border-[#E3EAE4] py-2 transition-colors last:border-b-0 sm:border-b"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#2A3B31] group-hover:text-[#2B6244] group-hover:underline sm:text-sm">
                    {item.title}
                  </p>
                  <p className="truncate text-[11px] text-[#4E6156]">
                    {SHARING_METHOD_LABELS[item.sharing_method]}
                    {item.allow_buyout && item.sharing_method !== "DONATION"
                      ? item.buyout_reference_price
                        ? ` · Tawar ${formatRupiah(item.buyout_reference_price)}`
                        : " · Tawar beli"
                      : ""}
                    {` · ${item.owner?.full_name ?? "Mahasiswa"}`}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-[#4E6156] group-hover:text-[#2B6244]">
                  Lihat
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {categories.length > 0 ? (
        <section
          aria-labelledby="heading-categories"
          className="space-y-2.5 border-t border-[#D9E2DB] pt-6"
        >
          <h2 id="heading-categories" className="text-xs font-semibold text-[#4E6156]">
            Telusuri berdasarkan kategori
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/explore?category=${encodeURIComponent(cat.slug)}`}
                className="group inline-flex items-center gap-2 py-1.5 text-xs font-medium text-[#3B4C42] transition-colors hover:text-[#2B6244] sm:text-sm"
              >
                <CategoryIcon
                  iconName={cat.icon_name}
                  className="h-3.5 w-3.5 shrink-0 text-[#6E7E74] transition-colors group-hover:text-[#2B6244]"
                />
                <span className="truncate group-hover:underline">{cat.name}</span>
              </Link>
            ))}

            <Link
              href="/explore"
              className="group inline-flex items-center gap-2 py-1.5 text-xs font-medium text-[#2B6244] transition-colors hover:text-[#1E4731] sm:text-sm"
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate group-hover:underline">Semua kategori</span>
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
