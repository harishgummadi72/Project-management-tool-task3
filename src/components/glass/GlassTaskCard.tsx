"use client";

import React from "react";
import { Calendar, CheckSquare, MessageSquare, Paperclip, UserPlus } from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { cn } from "@/lib/utils";
import { GlassAvatarGroup } from "./GlassAvatar";

export interface TaskCardItem {
  id: string;
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: string;
  dueDate?: string | Date | null;
  completedAt?: string | Date | null;
  assignees?: { user: { id: string; name: string; image?: string | null } }[];
  labels?: { label: { id: string; name: string; color: string } }[];
  _count?: { comments?: number; attachments?: number };
  checklists?: { items: { isCompleted: boolean }[] }[];
}

const priorityBadge: Record<TaskCardItem["priority"], { label: string; cls: string }> = {
  LOW: {
    label: "Low",
    cls: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-400/20",
  },
  MEDIUM: {
    label: "Medium",
    cls: "bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-400/25",
  },
  HIGH: {
    label: "High",
    cls: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-400/25",
  },
  URGENT: {
    label: "Urgent",
    cls: "bg-red-500/15 text-red-600 dark:text-red-300 border-red-400/30",
  },
};

export function GlassTaskCard({
  task,
  onClick,
  isDragging = false,
  className,
}: {
  task: TaskCardItem;
  onClick?: () => void;
  isDragging?: boolean;
  className?: string;
}) {
  const due = task.dueDate ? new Date(task.dueDate) : null;
  const isOverdue = Boolean(due && !task.completedAt && isPast(due) && !isToday(due));

  const checklistItems = task.checklists?.flatMap((c) => c.items) ?? [];
  const completedCount = checklistItems.filter((i) => i.isCompleted).length;
  const commentCount = task._count?.comments ?? 0;
  const attachmentCount = task._count?.attachments ?? 0;
  const p = priorityBadge[task.priority] ?? priorityBadge.MEDIUM;

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "glass-surface rounded-2xl p-3.5 text-left transition-all duration-150 cursor-pointer group",
        "hover:border-indigo-400/50 dark:hover:border-indigo-400/40 hover:shadow-lg",
        isDragging && "ring-2 ring-indigo-500/60 shadow-2xl scale-[1.02] rotate-[0.5deg]",
        className
      )}
    >
      {/* Labels + Priority */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border",
            p.cls
          )}
        >
          {p.label}
        </span>
        {task.labels?.slice(0, 3).map(({ label }) => (
          <span
            key={label.id}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border border-white/15 bg-slate-900/5 dark:bg-white/6 text-slate-700 dark:text-slate-200"
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: label.color }}
            />
            {label.name}
          </span>
        ))}
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
        {task.title}
      </h4>

      {/* Footer Meta: always show Comments & Assignees clearly */}
      <div className="mt-3 pt-2.5 border-t border-slate-900/6 dark:border-white/8 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          {due && (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-medium",
                isOverdue
                  ? "text-red-500 dark:text-red-400"
                  : isToday(due)
                  ? "text-amber-500 dark:text-amber-400"
                  : ""
              )}
            >
              <Calendar className="w-3 h-3" />
              {format(due, "MMM d")}
            </span>
          )}
          {checklistItems.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="w-3 h-3" />
              {completedCount}/{checklistItems.length}
            </span>
          )}
          <span
            title="Comments & discussion"
            className="inline-flex items-center gap-1 group-hover:text-indigo-500 transition-colors"
          >
            <MessageSquare className="w-3 h-3" />
            {commentCount}
          </span>
          {attachmentCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="w-3 h-3" />
              {attachmentCount}
            </span>
          )}
        </div>

        {task.assignees && task.assignees.length > 0 ? (
          <GlassAvatarGroup
            users={task.assignees.map((a) => a.user)}
            max={3}
            size="xs"
          />
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-indigo-400">
            <UserPlus className="w-3 h-3" />
            Assign
          </span>
        )}
      </div>
    </div>
  );
}
