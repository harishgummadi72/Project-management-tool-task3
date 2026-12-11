"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { glassReveal, maskHeadingReveal, slideUp, staggerContainer } from "@/lib/motion";
import {
  LiquidGlassButton,
  LiquidGlassCard,
  LiquidGlassNotification,
  type NotificationItemData,
} from "@/components/liquid";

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
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-4xl space-y-6"
    >
      <motion.div
        variants={slideUp}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1"
      >
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-500 dark:text-violet-300">
            Inbox & Alerts
          </p>
          <motion.h1
            variants={maskHeadingReveal}
            className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            Notifications
          </motion.h1>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Real-time task assignments, @mentions, comments, and workspace invitations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <LiquidGlassButton
            size="sm"
            variant={unreadOnly ? "primary" : "secondary"}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            {unreadOnly ? "Showing Unread" : "Unread Only"}
          </LiquidGlassButton>
          {(data?.unreadCount ?? 0) > 0 && (
            <LiquidGlassButton
              size="sm"
              variant="secondary"
              onClick={markAllRead}
              icon={<CheckCheck className="w-4 h-4" />}
            >
              Mark all read
            </LiquidGlassButton>
          )}
        </div>
      </motion.div>

      <motion.div variants={glassReveal}>
        <LiquidGlassCard className="space-y-2.5">
          {isLoading ? (
            <p className="text-center text-sm text-slate-500 py-10">
              Loading notifications...
            </p>
          ) : items.length === 0 ? (
            <div className="text-center py-14 space-y-2">
              <Bell className="w-9 h-9 text-violet-400 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-300">
                No notifications to display.
              </p>
            </div>
          ) : (
            items.map((n) => (
              <LiquidGlassNotification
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
        </LiquidGlassCard>
      </motion.div>
    </motion.div>
  );
}
