"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useRealtimeUnreadCount(userId: string | null, initialCount: number) {
  const [realtimeDelta, setRealtimeDelta] = useState<{
    base: number;
    value: number;
  } | null>(null);

  const initialCountRef = useRef(initialCount);
  useEffect(() => {
    initialCountRef.current = initialCount;
  }, [initialCount]);

  const unreadCount =
    realtimeDelta && realtimeDelta.base === initialCount
      ? realtimeDelta.value
      : initialCount;

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          const base = initialCountRef.current;
          setRealtimeDelta((prev) => ({
            base,
            value: (prev && prev.base === base ? prev.value : base) + 1,
          }));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        async () => {
          const { count } = await supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("is_read", false);
          if (typeof count === "number") {
            setRealtimeDelta({ base: initialCountRef.current, value: count });
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  return unreadCount;
}
