import type { Metadata } from "next";
import Link from "next/link";
import { HandHelping, Plus } from "lucide-react";
import { NeedCard } from "@/components/needs/need-card";
import { NeedsFilters } from "@/components/needs/needs-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getCategories, getNeeds, getUserItems } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";
import type { SharingMethod } from "@/types/database";

export const metadata: Metadata = {
  title: "Papan Kebutuhan",
};

export default async function NeedsBoardPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    method?: string;
    status?: string;
    selected?: string;
  }>;
}) {
  const { supabase, user, profile } = await requireAuthenticatedContext("/needs");
  const params = await searchParams;

  const q = params.q ?? "";
  const category = params.category ?? "";
  const method = (["DONATION", "BORROWING", "EXCHANGE"].includes(params.method ?? "")
    ? params.method
    : "") as SharingMethod | "";
  const status = params.status ?? "";

  const [categories, needsRes, myItems] = await Promise.all([
    getCategories(supabase),
    getNeeds(supabase, { q, category, method, status }),
    getUserItems(supabase, user.id),
  ]);

  const myAvailableItems = myItems.filter((item) => item.status === "AVAILABLE");

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#D9E2DB] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2E25]">Papan Kebutuhan</h1>
        </div>
        <Button variant="warm" size="sm" asChild>
          <Link href="/needs/create">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tulis Kebutuhan
          </Link>
        </Button>
      </div>

      <NeedsFilters
        categories={categories}
        initialValues={{ q, category, method, status }}
      />

      {needsRes.error ? (
        <Alert variant="error" title="Gagal memuat papan kebutuhan">
          {needsRes.error}
        </Alert>
      ) : null}

      {!needsRes.error && needsRes.needs.length === 0 ? (
        <EmptyState
          icon={HandHelping}
          title="Belum ada catatan kebutuhan yang sesuai"
          description="Pasang kebutuhan barang praktikum, buku, atau perlengkapan kos agar teman yang memilikinya dapat menawarkan bantuan."
          actionLabel="Tulis Kebutuhan"
          actionHref="/needs/create"
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {needsRes.needs.map((need) => (
            <NeedCard
              key={need.id}
              need={need}
              currentUserId={user.id}
              isSuspended={profile.is_suspended}
              myAvailableItems={myAvailableItems}
              isHighlighted={params.selected === need.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
