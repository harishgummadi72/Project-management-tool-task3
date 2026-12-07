"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import {
  GlassNotification,
  type NotificationItemData,
} from "@/components/glass/GlassNotification";

export default function NotificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setActiveTaskId } = useAppStore();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading } = useQuery<{
    notifications: NotificationItemData[];
    unreadCount: number;
  }>({
    queryKey: ["notifications-page", unreadOnly],
    queryFn: async () => {
      const res = await fetch(
        `/api/notifications?limit=50&unread=${unreadOnly}`
      );
      if (!res.ok) throw new Error("Failed to load notifications");
      return res.json();
    },
  });

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["notifications-page"] });
  }

  async function markAllRead() {
    await fetch("/api/notifications/read-all", { method: "POST" });
    toast.success("All notifications marked as read");
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["notifications-page"] });
  }

  const items = data?.notifications ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Stay up to date with assignments, @mentions, comments, and workspace invitations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <GlassButton
            size="sm"
            variant={unreadOnly ? "primary" : "secondary"}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            {unreadOnly ? "Showing Unread" : "Show Unread Only"}
          </GlassButton>
          {(data?.unreadCount ?? 0) > 0 && (
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={markAllRead}
              icon={<CheckCheck className="w-4 h-4" />}
            >
              Mark all read
            </GlassButton>
          )}
        </div>
      </div>

      <GlassCard className="space-y-2">
        {isLoading ? (
          <p className="text-center text-sm text-slate-500 py-8">
            Loading notifications...
          </p>
        ) : items.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <Bell className="w-8 h-8 text-indigo-500 mx-auto" />
            <p className="text-sm text-slate-500">No notifications to display.</p>
          </div>
        ) : (
          items.map((n) => (
            <GlassNotification
              key={n.id}
              notification={n}
              onMarkRead={markRead}
              onClick={() => {
                if (!n.isRead) markRead(n.id);
                if (n.link) {
                  const u = new URL(n.link, "http://localhost");
                  const t = u.searchParams.get("task");
                  if (t) setActiveTaskId(t);
                  router.push(n.link);
                }
              }}
            />
          ))
        )}
      </GlassCard>
    </div>
  );
}
