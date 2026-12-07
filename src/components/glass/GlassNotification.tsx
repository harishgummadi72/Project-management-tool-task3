"use client";

import React from "react";
import { formatDistanceToNow } from "date-fns";
import { Bell, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassAvatar } from "./GlassAvatar";

export interface NotificationItemData {
  id: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string | Date;
  actor?: { id: string; name: string; image?: string | null } | null;
}

export function GlassNotification({
  notification,
  onClick,
  onMarkRead,
}: {
  notification: NotificationItemData;
  onClick?: () => void;
  onMarkRead?: (id: string) => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer",
        notification.isRead
          ? "hover:bg-slate-900/5 dark:hover:bg-white/5 opacity-80"
          : "bg-indigo-500/[0.08] dark:bg-indigo-500/[0.12] border border-indigo-500/20 hover:bg-indigo-500/[0.13]"
      )}
    >
      {notification.actor ? (
        <GlassAvatar
          name={notification.actor.name}
          image={notification.actor.image}
          size="sm"
        />
      ) : (
        <div className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-500 dark:text-indigo-300 flex items-center justify-center shrink-0">
          <Bell className="w-3.5 h-3.5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {notification.title}
          </p>
          {!notification.isRead && (
            <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
          )}
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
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
              className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              <Check className="w-3 h-3" />
              Mark read
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
