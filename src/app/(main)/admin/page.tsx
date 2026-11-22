import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { getAdminOverviewData } from "@/lib/data/queries";
import { requireAdminContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Moderasi Administrator",
};

export default async function AdminPage() {
  const { supabase, user } = await requireAdminContext();
  const data = await getAdminOverviewData(supabase);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#D9E2DB] pb-3.5">
        <h1 className="text-2xl font-bold text-[#1E2E25]">Dashboard Administrator</h1>
        <span className="rounded-lg border border-[#C0CEC4] bg-white px-2.5 py-1 text-xs font-semibold text-[#1E2E25]">
          Admin
        </span>
      </div>

      <AdminDashboardClient
        currentAdminId={user.id}
        users={data.users}
        items={data.items}
        categories={data.categories}
        reports={data.reports}
        stats={data.stats}
      />
    </div>
  );
}
