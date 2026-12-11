"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppStore } from "@/stores/app-store";
import { glassReveal, maskHeadingReveal, slideUp, staggerContainer } from "@/lib/motion";
import { LiquidGlassCard, LiquidGlassSurface } from "@/components/liquid";

interface AnalyticsResponse {
  summary: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionRate: number;
  };
  statusDistribution: { name: string; count: number }[];
  priorityDistribution: { priority: string; count: number }[];
  memberWorkload: {
    id: string;
    name: string;
    total: number;
    completed: number;
    open: number;
  }[];
  projectProgress: {
    id: string;
    name: string;
    key: string;
    color: string;
    total: number;
    completed: number;
    progress: number;
  }[];
  completionTrends: { date: string; completed: number; created: number }[];
}

const COLORS = ["#06b6d4", "#3b82f6", "#10b981", "#f59e0b", "#f43f5e", "#a855f7"];

export default function AnalyticsPage() {
  const { activeWorkspaceId } = useAppStore();

  const { data, isLoading } = useQuery<AnalyticsResponse>({
    queryKey: ["analytics", activeWorkspaceId],
    queryFn: async () => {
      const qs = activeWorkspaceId ? `?workspaceId=${activeWorkspaceId}` : "";
      const res = await fetch(`/api/analytics${qs}`);
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json();
    },
  });

  const s = data?.summary;

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-7xl space-y-6"
    >
      <motion.div variants={slideUp} className="space-y-1 pt-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-500 dark:text-violet-300">
          Workspace Telemetry
        </p>
        <motion.h1
          variants={maskHeadingReveal}
          className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white"
        >
          Workspace Analytics
        </motion.h1>
        <p className="text-sm text-slate-500 dark:text-slate-300">
          Real-time task throughput, member workload, and delivery health computed from PostgreSQL.
        </p>
      </motion.div>

      {/* Large Editorial Telemetry Strip */}
      <motion.div variants={glassReveal}>
        <LiquidGlassSurface elevation="surface" className="overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-900/8 dark:divide-white/[0.08]">
            {[
              { label: "Total Tasks", val: s?.totalTasks ?? 0, dot: "bg-indigo-400" },
              { label: "Completed", val: s?.completedTasks ?? 0, dot: "bg-emerald-400" },
              { label: "Pending", val: s?.pendingTasks ?? 0, dot: "bg-amber-400" },
              { label: "In Progress", val: s?.inProgressTasks ?? 0, dot: "bg-violet-400" },
              { label: "Overdue", val: s?.overdueTasks ?? 0, dot: "bg-rose-500" },
              { label: "Completion", val: `${s?.completionRate ?? 0}%`, dot: "bg-sky-400" },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {kpi.label}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${kpi.dot}`} />
                </div>
                <p className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {isLoading ? "—" : kpi.val}
                </p>
              </div>
            ))}
          </div>
        </LiquidGlassSurface>
      </motion.div>

      {/* Charts Row 1 */}
      <motion.div variants={slideUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LiquidGlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              14-Day Task Activity & Completion Trend
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.completionTrends ?? []}>
                <defs>
                  <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(12, 16, 33, 0.92)",
                    borderColor: "rgba(255,255,255,0.16)",
                    borderRadius: "14px",
                    color: "#fff",
                    backdropFilter: "blur(20px)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#60a5fa"
                  strokeWidth={2}
                  fill="url(#gradCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fill="url(#gradCompleted)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </LiquidGlassCard>

        <LiquidGlassCard className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Task Distribution by Status
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.statusDistribution ?? []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={4}
                >
                  {(data?.statusDistribution ?? []).map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(12, 16, 33, 0.92)",
                    borderColor: "rgba(255,255,255,0.16)",
                    borderRadius: "14px",
                    color: "#fff",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {(data?.statusDistribution ?? []).map((item, idx) => (
              <span key={item.name} className="inline-flex items-center gap-1.5 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                {item.name} ({item.count})
              </span>
            ))}
          </div>
        </LiquidGlassCard>
      </motion.div>

      {/* Charts Row 2 */}
      <motion.div variants={slideUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LiquidGlassCard className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Member Workload
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.memberWorkload ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(12, 16, 33, 0.92)",
                    borderColor: "rgba(255,255,255,0.16)",
                    borderRadius: "14px",
                    color: "#fff",
                  }}
                />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                <Bar dataKey="open" name="Open" stackId="a" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </LiquidGlassCard>

        <LiquidGlassCard className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Project Performance
          </h2>
          <div className="space-y-4">
            {(data?.projectProgress ?? []).length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No project data available.
              </p>
            ) : (
              data?.projectProgress.map((p) => (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      <span className="font-mono text-violet-400 mr-1.5">{p.key}</span>
                      {p.name}
                    </span>
                    <span className="font-mono text-slate-400">
                      {p.completed}/{p.total} ({p.progress}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </LiquidGlassCard>
      </motion.div>
    </motion.div>
  );
}
