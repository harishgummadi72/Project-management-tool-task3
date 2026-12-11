"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isPast,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { glassReveal, maskHeadingReveal, slideUp, staggerContainer } from "@/lib/motion";
import { LiquidGlassButton, LiquidGlassCard } from "@/components/liquid";

interface CalendarResponse {
  projects: {
    id: string;
    name: string;
    key: string;
    color: string;
    dueDate: string;
    status: string;
  }[];
  tasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string | null;
    startDate: string | null;
    completedAt: string | null;
    project: { id: string; name: string; key: string; color: string };
  }[];
}

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveTaskId } = useAppStore();
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [cursorDate, setCursorDate] = useState(new Date());

  const { data, isLoading } = useQuery<CalendarResponse>({
    queryKey: ["calendar", activeWorkspaceId],
    queryFn: async () => {
      const qs = activeWorkspaceId ? `?workspaceId=${activeWorkspaceId}` : "";
      const res = await fetch(`/api/calendar${qs}`);
      if (!res.ok) throw new Error("Failed to load calendar");
      return res.json();
    },
  });

  const tasks = data?.tasks ?? [];
  const projects = data?.projects ?? [];

  function stepDate(direction: -1 | 1) {
    if (view === "month") {
      setCursorDate(
        direction === 1 ? addMonths(cursorDate, 1) : subMonths(cursorDate, 1)
      );
    } else if (view === "week") {
      setCursorDate(
        direction === 1 ? addWeeks(cursorDate, 1) : subWeeks(cursorDate, 1)
      );
    } else {
      setCursorDate(
        direction === 1 ? addDays(cursorDate, 1) : subDays(cursorDate, 1)
      );
    }
  }

  async function rescheduleTask(taskId: string, newDate: Date) {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dueDate: new Date(`${format(newDate, "yyyy-MM-dd")}T17:00:00.000Z`).toISOString(),
      }),
    });
    if (res.ok) {
      toast.success(`Rescheduled to ${format(newDate, "MMM d")}`);
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }
  }

  const days =
    view === "month"
      ? eachDayOfInterval({
          start: startOfWeek(startOfMonth(cursorDate)),
          end: endOfWeek(endOfMonth(cursorDate)),
        })
      : view === "week"
      ? eachDayOfInterval({
          start: startOfWeek(cursorDate),
          end: endOfWeek(cursorDate),
        })
      : [cursorDate];

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-7xl space-y-6"
    >
      <motion.div
        variants={slideUp}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1"
      >
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-500 dark:text-violet-300">
            Schedule & Deadlines
          </p>
          <motion.h1
            variants={maskHeadingReveal}
            className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            Calendar
          </motion.h1>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Drag tasks onto any date to reschedule or click an event to open details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl liquid-recessed">
            {(["month", "week", "day"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer transition-all ${
                  view === mode
                    ? "bg-violet-500 text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-300 hover:text-white"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <LiquidGlassButton
              size="xs"
              variant="secondary"
              onClick={() => stepDate(-1)}
              icon={<ChevronLeft className="w-3.5 h-3.5" />}
            />
            <LiquidGlassButton
              size="xs"
              variant="secondary"
              onClick={() => setCursorDate(new Date())}
            >
              Today
            </LiquidGlassButton>
            <LiquidGlassButton
              size="xs"
              variant="secondary"
              onClick={() => stepDate(1)}
              icon={<ChevronRight className="w-3.5 h-3.5" />}
            />
          </div>
        </div>
      </motion.div>

      <motion.div variants={glassReveal}>
        <LiquidGlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-violet-400" />
              {view === "day"
                ? format(cursorDate, "EEEE, MMMM d, yyyy")
                : format(cursorDate, "MMMM yyyy")}
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {tasks.length} tasks · {projects.length} milestones
            </span>
          </div>

          {isLoading ? (
            <p className="text-center text-sm text-slate-500 py-10">
              Loading calendar...
            </p>
          ) : (
            <>
              {view !== "day" && (
                <div className="hidden sm:grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
              )}

              <div
                className={`grid gap-2 ${
                  view === "day" ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-7"
                }`}
              >
                {days.map((day) => {
                  const dayTasks = tasks.filter(
                    (t) => t.dueDate && isSameDay(new Date(t.dueDate), day)
                  );
                  const dayProjects = projects.filter(
                    (p) => p.dueDate && isSameDay(new Date(p.dueDate), day)
                  );
                  const outsideMonth =
                    view === "month" && !isSameMonth(day, cursorDate);

                  return (
                    <div
                      key={day.toISOString()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const taskId = e.dataTransfer.getData("text/taskId");
                        if (taskId) rescheduleTask(taskId, day);
                      }}
                      className={`rounded-2xl p-2.5 border transition-colors ${
                        view === "day" ? "min-h-[260px]" : "min-h-[108px]"
                      } ${
                        isToday(day)
                          ? "liquid-surface ring-2 ring-violet-400/60"
                          : outsideMonth
                          ? "opacity-40 border-transparent liquid-recessed"
                          : "liquid-recessed hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">
                          {format(day, view === "day" ? "MMMM d" : "d")}
                        </span>
                        {isToday(day) && (
                          <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-violet-500 text-white">
                            Today
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        {dayProjects.map((p) => (
                          <div
                            key={p.id}
                            className="px-2 py-1 rounded-lg text-[10px] font-semibold text-white truncate shadow-sm"
                            style={{ backgroundColor: p.color }}
                          >
                            Due: {p.name}
                          </div>
                        ))}

                        {dayTasks.map((t) => {
                          const done =
                            Boolean(t.completedAt) ||
                            t.status.toLowerCase() === "done";
                          const overdue =
                            !done &&
                            t.dueDate &&
                            isPast(new Date(t.dueDate)) &&
                            !isToday(new Date(t.dueDate));
                          return (
                            <button
                              key={t.id}
                              type="button"
                              draggable
                              onDragStart={(e) =>
                                e.dataTransfer.setData("text/taskId", t.id)
                              }
                              onClick={() => setActiveTaskId(t.id)}
                              className={`w-full text-left px-2 py-1 rounded-lg text-[11px] font-medium truncate cursor-pointer transition-colors ${
                                overdue
                                  ? "bg-rose-500/20 text-rose-500 dark:text-rose-200 border border-rose-400/30"
                                  : done
                                  ? "bg-emerald-500/18 text-emerald-600 dark:text-emerald-200"
                                  : "bg-violet-500/18 text-violet-700 dark:text-violet-100 hover:bg-violet-500/30"
                              }`}
                            >
                              {t.project.key}: {t.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </LiquidGlassCard>
      </motion.div>
    </motion.div>
  );
}
