"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, CheckCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/community";
import { formatRelativeTimeID, NOTIFICATION_TYPE_LABELS } from "@/lib/utils/format";
import type { NotificationItem } from "@/types/database";

export function NotificationsList({
  notifications,
}: {
  notifications: NotificationItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const unread = notifications.filter((n) => !n.is_read);

  function handleMarkRead(id: string) {
    startTransition(async () => {
      await markNotificationReadAction(id);
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      await markAllNotificationsReadAction();
      router.refresh();
    });
  }

  function renderItems(list: NotificationItem[], emptyTitle: string, emptyDesc: string) {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={Bell}
          title={emptyTitle}
          description={emptyDesc}
          actionLabel="Buka Katalog"
          actionHref="/explore"
        />
      );
    }

    return (
      <div className="divide-y divide-[#D4DDD6] overflow-hidden rounded-xl border border-[#D4DDD6] bg-white">
        {list.map((notif) => (
          <article
            key={notif.id}
            className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5 ${
              notif.is_read
                ? "bg-white"
                : "border-l-4 border-l-[#9E4710] bg-[#FDF3EB]/40"
            }`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={notif.is_read ? "neutral" : "warning"}>
                  {NOTIFICATION_TYPE_LABELS[notif.type]}
                </Badge>
                <span className="text-xs text-[#4E6156]">
                  {formatRelativeTimeID(notif.created_at)}
                </span>
              </div>
              <h2 className="text-sm font-bold text-[#1B2A21]">{notif.title}</h2>
              <p className="text-xs leading-relaxed text-[#33443A]">{notif.body}</p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {notif.link_url ? (
                <Button
                  size="sm"
                  variant={notif.is_read ? "outline" : "default"}
                  asChild
                  onClick={() => {
                    if (!notif.is_read) handleMarkRead(notif.id);
                  }}
                >
                  <Link href={notif.link_url}>Buka</Link>
                </Button>
              ) : !notif.is_read ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => handleMarkRead(notif.id)}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Tandai Dibaca
                </Button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs defaultValue="all" className="w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TabsList aria-label="Filter kotak notifikasi">
              <TabsTrigger value="all">Semua ({notifications.length})</TabsTrigger>
              <TabsTrigger value="unread">Belum Dibaca ({unread.length})</TabsTrigger>
            </TabsList>

            {unread.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleMarkAllRead}
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai Semua Dibaca
              </Button>
            ) : null}
          </div>

          <TabsContent value="all">
            {renderItems(
              notifications,
              "Kotak notifikasi kosong",
              "Pembaruan status permintaan, tenggat pinjam, dan respons papan kebutuhan tercatat di sini.",
            )}
          </TabsContent>

          <TabsContent value="unread">
            {renderItems(
              unread,
              "Tidak ada notifikasi baru",
              "Seluruh pemberitahuan sudah Anda periksa.",
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
