"use client";

import React from "react";
import { Calendar, CheckSquare, MessageSquare, Paperclip, UserPlus } from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { cn } from "@/lib/utils";
import { LiquidGlassAvatarGroup } from "./LiquidGlassAvatar";

export interface TaskCardItem {
  id: string;
  title: string;
  description?: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: string;
  dueDate?: string | Date | null;
  completedAt?: string | Date | null;
  assignees?: { user: { id: string; name: string; image?: string | null } }[];
  labels?: { label: { id: string; name: string; color: string } }[];
  _count?: { comments?: number; attachments?: number };
  checklists?: { items: { isCompleted: boolean }[] }[];
}

const priorityBadge: Record<
  TaskCardItem["priority"],
  { label: string; dot: string; cls: string }
> = {
  LOW: {
    label: "Low",
    dot: "bg-slate-400",
    cls: "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-400/20",
  },
  MEDIUM: {
    label: "Medium",
    dot: "bg-sky-400",
    cls: "bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-400/25",
  },
  HIGH: {
    label: "High",
    dot: "bg-amber-400",
    cls: "bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-400/25",
  },
  URGENT: {
    label: "Urgent",
    dot: "bg-rose-500",
    cls: "bg-rose-500/14 text-rose-600 dark:text-rose-300 border-rose-400/30",
  },
};

export function LiquidGlassTaskCard({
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
  const checklistPct =
    checklistItems.length > 0
      ? Math.round((completedCount / checklistItems.length) * 100)
      : 0;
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
        "liquid-surface liquid-rim rounded-2xl p-3.5 text-left transition-all duration-200 cursor-pointer group",
        "hover:-translate-y-0.5 hover:border-violet-400/45 hover:shadow-[0_18px_36px_-14px_rgba(139,92,246,0.32)]",
        isDragging &&
          "ring-2 ring-violet-400/75 shadow-[0_28px_56px_-12px_rgba(139,92,246,0.45)] scale-[1.03] rotate-[0.75deg]",
        className
      )}
    >
      {/* Top Row: Priority & Labels */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border",
            p.cls
          )}
        >
          <span className={cn("w-1.5 h-1.5 rounded-full", p.dot)} />
          {p.label}
        </span>

        {task.labels?.slice(0, 3).map(({ label }) => (
          <span
            key={label.id}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border border-white/10 bg-white/[0.04] text-slate-700 dark:text-slate-200"
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: label.color }}
            />
            {label.name}
          </span>
        ))}
      </div>

      {/* Title & Optional Description Preview */}
      <h4 className="text-[13.5px] font-semibold text-slate-900 dark:text-white leading-snug group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
        {task.title}
      </h4>

      {task.description && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Checklist Progress Bar */}
      {checklistItems.length > 0 && (
        <div className="mt-2.5 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="w-3 h-3 text-violet-400" />
              Checklist
            </span>
            <span className="font-mono">
              {completedCount}/{checklistItems.length}
            </span>
          </div>
          <div className="h-1 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-violet-400 transition-all duration-300"
              style={{ width: `${checklistPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer Meta */}
      <div className="mt-3 pt-2.5 border-t border-slate-900/6 dark:border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          {due && (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-medium",
                isOverdue
                  ? "text-rose-500 dark:text-rose-400"
                  : isToday(due)
                  ? "text-amber-500 dark:text-amber-300"
                  : ""
              )}
            >
              <Calendar className="w-3 h-3" />
              {format(due, "MMM d")}
            </span>
          )}
          <span
            title="Comments & discussion"
            className="inline-flex items-center gap-1 group-hover:text-violet-400 transition-colors"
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
          <LiquidGlassAvatarGroup
            users={task.assignees.map((a) => a.user)}
            max={3}
            size="xs"
          />
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-violet-400 transition-colors">
            <UserPlus className="w-3 h-3" />
            Assign
          </span>
        )}
      </div>
    </div>
  );
}
