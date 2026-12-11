"use client";

import React from "react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { Bell, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiquidGlassAvatar } from "./LiquidGlassAvatar";

export interface NotificationItemData {
  id: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string | Date;
  actor?: { id: string; name: string; image?: string | null } | null;
}

export function LiquidGlassNotification({
  notification,
  onClick,
  onMarkRead,
}: {
  notification: NotificationItemData;
  onClick?: () => void;
  onMarkRead?: (id: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 p-3 rounded-2xl transition-all duration-150 cursor-pointer",
        notification.isRead
          ? "hover:bg-white/[0.05] opacity-75"
          : "liquid-surface ring-1 ring-violet-400/25 bg-gradient-to-r from-violet-500/[0.12] to-indigo-500/[0.06] hover:brightness-110"
      )}
    >
      {notification.actor ? (
        <LiquidGlassAvatar
          name={notification.actor.name}
          image={notification.actor.image}
          size="sm"
        />
      ) : (
        <div className="w-7 h-7 rounded-full bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
          <Bell className="w-3.5 h-3.5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {notification.title}
          </p>
          {!notification.isRead && (
            <span className="w-2 h-2 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.9)] shrink-0" />
          )}
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
          {notification.message}
        </p>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            {formatDistanceToNow(new Date(notification.createdAt), {
              addSuffix: true,
            })}
          </span>
          {!notification.isRead && onMarkRead && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMarkRead(notification.id);
              }}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
            >
              <Check className="w-3 h-3" />
              Mark read
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
