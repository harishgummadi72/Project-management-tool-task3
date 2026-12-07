"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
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
import { CheckCircle2, Clock, FolderKanban, AlertTriangle } from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { GlassCard } from "@/components/glass/GlassCard";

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

const COLORS = ["#6366f1", "#8b5cf6", "#3b82f6", "#f59e0b", "#10b981"];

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
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Workspace Analytics
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Real-time task throughput, workload distribution, and project health computed from PostgreSQL.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: "Total Tasks", val: s?.totalTasks ?? 0, icon: FolderKanban, color: "text-indigo-500" },
          { label: "Completed", val: s?.completedTasks ?? 0, icon: CheckCircle2, color: "text-emerald-500" },
          { label: "Pending", val: s?.pendingTasks ?? 0, icon: Clock, color: "text-amber-500" },
          { label: "In Progress", val: s?.inProgressTasks ?? 0, icon: Clock, color: "text-violet-500" },
          { label: "Overdue", val: s?.overdueTasks ?? 0, icon: AlertTriangle, color: "text-red-500" },
          { label: "Completion %", val: `${s?.completionRate ?? 0}%`, icon: CheckCircle2, color: "text-blue-500" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <GlassCard key={kpi.label} padding="sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">
                  {kpi.label}
                </span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                {isLoading ? "—" : kpi.val}
              </p>
            </GlassCard>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            14-Day Task Activity & Completion Trend
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.completionTrends ?? []}>
                <defs>
                  <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#8b5cf6"
                  fill="url(#gradCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#6366f1"
                  fill="url(#gradCompleted)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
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
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {(data?.statusDistribution ?? []).map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "12px",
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
        </GlassCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Member Workload
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.memberWorkload ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                <Bar dataKey="open" name="Open" stackId="a" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Project Progress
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
                    <span className="font-medium text-slate-900 dark:text-white">
                      {p.key} · {p.name}
                    </span>
                    <span className="text-slate-500">
                      {p.completed}/{p.total} ({p.progress}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
