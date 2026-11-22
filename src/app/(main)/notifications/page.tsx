import type { Metadata } from "next";
import { NotificationsList } from "@/components/notifications/notifications-list";
import { getNotifications } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Notifikasi",
};

export default async function NotificationsPage() {
  const { supabase, user } = await requireAuthenticatedContext("/notifications");
  const { notifications, unreadCount } = await getNotifications(supabase, user.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#D9E2DB] pb-3.5">
        <h1 className="text-2xl font-bold text-[#1E2E25]">Notifikasi</h1>
        <span className="text-xs font-medium text-[#4E6156]">
          {unreadCount} belum dibaca &middot; {notifications.length} total
        </span>
      </div>

      <NotificationsList notifications={notifications} />
    </div>
  );
}
