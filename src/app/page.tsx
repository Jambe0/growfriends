import type { Metadata } from "next";
import Link from "next/link";
import { HandHelping, Package, Search } from "lucide-react";
import { ItemCard } from "@/components/items/item-card";
import { PublicOrAuthShell } from "@/components/layout/public-or-auth-shell";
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
  getItems,
  getNeeds,
} from "@/lib/data/queries";
import { getAuthContext } from "@/lib/supabase/server";
import { cn } from "@/lib/utils/cn";
import { formatRelativeTimeID, formatRupiah } from "@/lib/utils/format";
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
  const { configured, supabase, user, profile, unreadCount } = await getAuthContext();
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
          getItems(supabase, {
            status: "AVAILABLE",
            method: activeMethod,
            buyoutOnly,
            sort: "newest",
            limit: wantsRecommendations ? 18 : 9,
          }),
          getNeeds(supabase, {
            status: "OPEN",
            limit: 4,
            includeResponses: false,
          }),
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
    <PublicOrAuthShell profile={profile} unreadCount={unreadCount}>
      <div className="space-y-12">
        {!configured ? <SetupBanner /> : null}

        <section className="space-y-5 border-b border-[#D9E2DB] pb-5">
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
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4E6156]"
                  aria-hidden="true"
                />
                <Input
                  id="home-search-input"
                  name="q"
                  placeholder="Cari buku, kalkulator, jas lab..."
                  className="min-h-11 bg-white pl-10 text-sm"
                />
              </div>
              <Button type="submit" variant="secondary" className="min-h-11 px-4">
                Cari
              </Button>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Filter cepat metode berbagi"
              className="flex items-center gap-1 overflow-x-auto pb-0.5"
            >
              {QUICK_TABS.map((tab) => {
                const isActive = activeTabKey === tab.key;
                return (
                  <Link
                    key={tab.key}
                    href={tab.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors",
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
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#2B6244] hover:underline"
            >
              Filter lengkap
            </Link>
          </div>
        </section>

        <section aria-labelledby="heading-recent-items" className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="heading-recent-items" className="text-lg font-bold text-[#1E2E25] sm:text-xl">
              {sectionHeading}
            </h2>
            <Link
              href={exploreAllHref}
              className="text-sm font-semibold text-[#2B6244] hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          {recentRes.error ? (
            <Alert variant="error" title="Gagal memuat katalog">
              {recentRes.error}
            </Alert>
          ) : recentRes.items.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentRes.items.map((item) => (
                <ItemCard key={item.id} item={item} />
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
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#FAFBF8] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SharingMethodBadge method={need.preferred_method} />
                      <h3 className="truncate text-sm font-bold text-[#1E2E25] sm:text-base">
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
          <section aria-labelledby="heading-recommended" className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="heading-recommended" className="text-lg font-bold text-[#1E2E25]">
                Sekitar Fakultasmu
              </h2>
              <span className="text-xs font-medium text-[#4E6156]">{profile.faculty}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {recommendedItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#D9E2DB] bg-white px-4 py-3.5 transition-colors hover:border-[#2B6244]"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SharingMethodBadge method={item.sharing_method} />
                      {item.allow_buyout && item.sharing_method !== "DONATION" ? (
                        <span className="text-xs font-semibold text-[#9A4312]">
                          {item.buyout_reference_price
                            ? `Tawar beli · ${formatRupiah(item.buyout_reference_price)}`
                            : "Bisa tawar beli"}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-sm font-bold text-[#1E2E25]">{item.title}</p>
                    <p className="truncate text-xs text-[#4E6156]">
                      {item.owner?.full_name ?? "Mahasiswa"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#2B6244]">Buka</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {categories.length > 0 ? (
          <section
            aria-labelledby="heading-categories"
            className="space-y-3 border-t border-[#D9E2DB] pt-8"
          >
            <h2 id="heading-categories" className="text-sm font-bold text-[#1E2E25]">
              Telusuri Berdasarkan Kategori
            </h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/explore?category=${encodeURIComponent(cat.slug)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#D9E2DB] bg-white px-3.5 text-sm font-medium text-[#1E2E25] transition-colors hover:border-[#2B6244] hover:bg-[#E6F0E8]/60"
                >
                  <CategoryIcon iconName={cat.icon_name} className="h-4 w-4 text-[#2B6244]" />
                  {cat.name}
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </PublicOrAuthShell>
  );
}
