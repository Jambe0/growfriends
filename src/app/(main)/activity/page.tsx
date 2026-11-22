import type { Metadata } from "next";
import { ActivityList } from "@/components/requests/activity-list";
import { getUserRequests } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Buku Aktivitas",
};

export default async function ActivityPage() {
  const { supabase, user } = await requireAuthenticatedContext("/activity");
  const requests = await getUserRequests(supabase, user.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#D9E2DB] pb-3.5">
        <h1 className="text-2xl font-bold text-[#1E2E25]">Aktivitas</h1>
        <span className="text-xs font-medium text-[#4E6156]">{requests.length} catatan</span>
      </div>

      <ActivityList requests={requests} currentUserId={user.id} />
    </div>
  );
}
