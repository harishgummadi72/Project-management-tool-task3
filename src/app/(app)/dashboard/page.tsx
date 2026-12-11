"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format, formatDistanceToNow, isPast, isToday } from "date-fns";
import {
  ArrowUpRight,
  Briefcase,
  Check,
  Clock,
  FolderKanban,
  MailCheck,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import {
  glassReveal,
  maskHeadingReveal,
  slideUp,
  staggerContainer,
} from "@/lib/motion";
import {
  LiquidGlassAvatar,
  LiquidGlassAvatarGroup,
  LiquidGlassButton,
  LiquidGlassCard,
  LiquidGlassInput,
  LiquidGlassModal,
  LiquidGlassSurface,
  LiquidGlassTextarea,
} from "@/components/liquid";

interface DashboardResponse {
  workspaces: { id: string; name: string; role: string }[];
  activeWorkspace: {
    id: string;
    name: string;
    description: string | null;
    role: string;
  } | null;
  stats: {
    totalProjects: number;
    activeProjects: number;
    totalAssignedTasks: number;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
  };
  recentProjects: {
    id: string;
    name: string;
    key: string;
    description: string | null;
    status: string;
    color: string;
    dueDate: string | null;
    progress: number;
    taskCount: number;
    completedTaskCount: number;
    members: { id: string; name: string; image: string | null }[];
  }[];
  myTasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string | null;
    completedAt: string | null;
    project: { id: string; name: string; key: string; color: string };
    assignees?: { user: { id: string; name: string; image: string | null } }[];
  }[];
  activities: {
    id: string;
    action: string;
    createdAt: string;
    metadata: Record<string, unknown> | null;
    actor: { id: string; name: string; image: string | null };
    project: { id: string; name: string; key: string } | null;
    task: { id: string; title: string } | null;
  }[];
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const priorityDot: Record<string, string> = {
  URGENT: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]",
  HIGH: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]",
  MEDIUM: "bg-sky-400",
  LOW: "bg-slate-400",
};

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    activeWorkspaceId,
    setActiveWorkspaceId,
    setActiveTaskId,
    setCommandSearchOpen,
  } = useAppStore();

  const [createWsOpen, setCreateWsOpen] = useState(false);
  const [wsName, setWsName] = useState("");
  const [wsDesc, setWsDesc] = useState("");
  const [creatingWs, setCreatingWs] = useState(false);

  const [createProjOpen, setCreateProjOpen] = useState(false);
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [creatingProj, setCreatingProj] = useState(false);

  const { data: meData } = useQuery<{
    user: { id: string; name: string; email: string; image: string | null };
  }>({
    queryKey: ["me"],
    queryFn: async () => (await fetch("/api/auth/me")).json(),
  });

  const { data: pendingInvites } = useQuery<{
    invitations: {
      id: string;
      role: string;
      workspace: { id: string; name: string };
      invitedBy: { name: string };
    }[];
  }>({
    queryKey: ["pending-invitations"],
    queryFn: async () => (await fetch("/api/invitations/pending")).json(),
  });

  const { data, isLoading } = useQuery<DashboardResponse>({
    queryKey: ["dashboard", activeWorkspaceId],
    queryFn: async () => {
      const qs = activeWorkspaceId ? `?workspaceId=${activeWorkspaceId}` : "";
      const res = await fetch(`/api/dashboard${qs}`);
      if (!res.ok) throw new Error("Failed to load dashboard");
      return res.json();
    },
  });

  const user = meData?.user;
  const activeWs = data?.activeWorkspace;
  const stats = data?.stats;
  const canManageWorkspace = activeWs?.role === "OWNER" || activeWs?.role === "ADMIN";

  const totalAssigned = stats?.totalAssignedTasks ?? 0;
  const completedCount = stats?.completedTasks ?? 0;
  const completionPct =
    totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0;

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!wsName.trim()) return;
    setCreatingWs(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: wsName, description: wsDesc }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Failed to create workspace");
        return;
      }
      toast.success("Workspace created");
      setActiveWorkspaceId(d.workspace.id);
      setWsName("");
      setWsDesc("");
      setCreateWsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } finally {
      setCreatingWs(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWs || !projName.trim()) return;
    setCreatingProj(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWs.id,
          name: projName,
          description: projDesc,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Failed to create project");
        return;
      }
      toast.success("Project created");
      setProjName("");
      setProjDesc("");
      setCreateProjOpen(false);
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      router.push(`/projects/${d.project.id}`);
    } finally {
      setCreatingProj(false);
    }
  }

  async function quickToggleDone(taskId: string, currentlyDone: boolean) {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        completedAt: currentlyDone ? null : new Date().toISOString(),
      }),
    });
    if (res.ok) {
      toast.success(currentlyDone ? "Task reopened" : "Task completed");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }
  }

  async function respondInvitation(id: string, action: "accept" | "reject") {
    const res = await fetch(`/api/invitations/id/${id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success(action === "accept" ? "Joined workspace!" : "Invitation declined");
      if (d.workspaceId) setActiveWorkspaceId(d.workspaceId);
      queryClient.invalidateQueries({ queryKey: ["pending-invitations"] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } else {
      toast.error(d.error || "Failed to respond");
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-7xl space-y-6"
    >
      {/* 1. EDITORIAL HERO MASTHEAD */}
      <motion.section
        variants={slideUp}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pt-2"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full liquid-recessed text-violet-600 dark:text-violet-300">
              <Sparkles className="w-3 h-3" />
              {format(new Date(), "EEE, MMM d")}
            </span>
            {activeWs && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full liquid-recessed">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                {activeWs.name} · {activeWs.role}
              </span>
            )}
          </div>

          <motion.h1
            variants={maskHeadingReveal}
            className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-slate-900 dark:text-white leading-[1.1]"
          >
            {getTimeGreeting()}
            {user ? `, ${user.name.split(" ")[0]}` : ""}.
          </motion.h1>

          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            {activeWs
              ? `Tracking ${stats?.activeProjects ?? 0} active projects and ${
                  stats?.pendingTasks ?? 0
                } open tasks across ${activeWs.name}.`
              : "Accept a workspace invitation to see your team's projects, tasks, and updates."}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <LiquidGlassButton
            variant="secondary"
            size="sm"
            onClick={() => setCommandSearchOpen(true)}
            icon={<Search className="w-3.5 h-3.5 text-violet-400" />}
          >
            Quick Jump ⌘K
          </LiquidGlassButton>
          {canManageWorkspace && (
            <LiquidGlassButton
              variant="secondary"
              size="sm"
              onClick={() => setCreateWsOpen(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              New Workspace
            </LiquidGlassButton>
          )}
          {canManageWorkspace && activeWs && (
            <LiquidGlassButton
              size="sm"
              onClick={() => setCreateProjOpen(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              New Project
            </LiquidGlassButton>
          )}
        </div>
      </motion.section>

      {/* Pending Invitations Banner */}
      {(pendingInvites?.invitations?.length ?? 0) > 0 && (
        <motion.div variants={glassReveal}>
          <LiquidGlassCard variant="highlight" className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-400">
              <MailCheck className="w-4 h-4" />
              Pending Workspace Invitations
            </div>
            <div className="space-y-2">
              {pendingInvites!.invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl liquid-recessed"
                >
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                    <strong>{inv.invitedBy.name}</strong> invited you to{" "}
                    <strong>{inv.workspace.name}</strong> as {inv.role}
                  </p>
                  <div className="flex gap-2">
                    <LiquidGlassButton
                      size="xs"
                      onClick={() => respondInvitation(inv.id, "accept")}
                    >
                      Accept
                    </LiquidGlassButton>
                    <LiquidGlassButton
                      size="xs"
                      variant="secondary"
                      onClick={() => respondInvitation(inv.id, "reject")}
                    >
                      Decline
                    </LiquidGlassButton>
                  </div>
                </div>
              ))}
            </div>
          </LiquidGlassCard>
        </motion.div>
      )}

      {/* 2. ASYMMETRIC TELEMETRY BENTO */}
      <motion.section
        variants={glassReveal}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4"
      >
        {/* Left Completion Ring Hero Card */}
        <LiquidGlassCard
          variant="highlight"
          className="lg:col-span-4 flex items-center justify-between gap-5"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-500 dark:text-violet-300">
              Assigned tasks complete
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {isLoading ? "—" : `${completionPct}%`}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              {completedCount} of {totalAssigned} assigned tasks done
            </p>
          </div>

          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-900/10 dark:text-white/10"
              />
              <motion.circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="url(#velocityGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 32}
                initial={{ strokeDashoffset: 2 * Math.PI * 32 }}
                animate={{
                  strokeDashoffset:
                    2 * Math.PI * 32 * (1 - Math.min(1, completionPct / 100)),
                }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
              <defs>
                <linearGradient id="velocityGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="38%" stopColor="#3b82f6" />
                  <stop offset="72%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#f43f5e" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-xs font-mono font-semibold text-slate-900 dark:text-white">
              {completedCount}/{totalAssigned}
            </span>
          </div>
        </LiquidGlassCard>

        {/* Right Editorial Telemetry Strip */}
        <LiquidGlassSurface
          elevation="surface"
          className="lg:col-span-8 p-0 overflow-hidden"
        >
          <div className="grid grid-cols-2 sm:grid-cols-5 h-full divide-y sm:divide-y-0 sm:divide-x divide-slate-900/8 dark:divide-white/[0.08]">
            {[
              {
                label: "Active Projects",
                value: stats?.activeProjects ?? 0,
                dot: "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.75)]",
                accent: "text-cyan-500 dark:text-cyan-300",
                sub: `${stats?.totalProjects ?? 0} total`,
              },
              {
                label: "Total Tasks",
                value: stats?.totalAssignedTasks ?? 0,
                dot: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.75)]",
                accent: "text-sky-500 dark:text-sky-300",
                sub: "Assigned",
              },
              {
                label: "Completed",
                value: stats?.completedTasks ?? 0,
                dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]",
                accent: "text-emerald-500 dark:text-emerald-300",
                sub: "Shipped",
              },
              {
                label: "Pending",
                value: stats?.pendingTasks ?? 0,
                dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]",
                accent: "text-amber-500 dark:text-amber-300",
                sub: "In pipeline",
              },
              {
                label: "Overdue",
                value: stats?.overdueTasks ?? 0,
                dot: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]",
                accent: "text-rose-500 dark:text-rose-300",
                sub: "Needs focus",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="p-4 sm:p-5 flex flex-col justify-between gap-3 hover:bg-white/[0.04] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                    {item.label}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                </div>
                <div>
                  <p className={`text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${item.accent}`}>
                    {isLoading ? "—" : item.value}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </LiquidGlassSurface>
      </motion.section>

      {/* Main Content */}
      {!activeWs && !isLoading ? (
        <LiquidGlassCard padding="lg" className="text-center space-y-4">
          <Briefcase className="w-10 h-10 text-violet-400 mx-auto" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Create your first workspace
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-300 max-w-md mx-auto">
            Workspaces organize your team&apos;s projects, Kanban boards, schedules, and analytics in one calm spatial view.
          </p>
          <LiquidGlassButton onClick={() => setCreateWsOpen(true)}>
            Create Workspace
          </LiquidGlassButton>
        </LiquidGlassCard>
      ) : (
        <>
          {/* 3. PROJECTS SHOWCASE */}
          <motion.section variants={slideUp} className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FolderKanban className="w-4 h-4 text-violet-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Projects
                </h2>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full liquid-recessed text-slate-500 dark:text-slate-300">
                  {data?.recentProjects.length ?? 0}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {activeWs && (
                  <Link
                    href={`/workspaces/${activeWs.id}`}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-300 hover:text-violet-400 transition-colors"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Team & Roles
                  </Link>
                )}
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1 text-xs font-medium text-violet-500 dark:text-violet-300 hover:underline"
                >
                  All projects <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {data?.recentProjects.length === 0 ? (
              <LiquidGlassCard className="text-center py-10 space-y-3">
                <p className="text-sm text-slate-500 dark:text-slate-300">
                  No projects in {activeWs?.name} yet.
                </p>
                <LiquidGlassButton
                  size="sm"
                  onClick={() => setCreateProjOpen(true)}
                >
                  Create First Project
                </LiquidGlassButton>
              </LiquidGlassCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {data?.recentProjects.map((proj) => (
                  <Link key={proj.id} href={`/projects/${proj.id}`}>
                    <LiquidGlassCard
                      hoverable
                      className="h-full flex flex-col justify-between gap-4 relative"
                    >
                      {/* Top chromatic hairline accent */}
                      <div
                        className="absolute top-0 left-0 right-0 h-[2px] opacity-80"
                        style={{ backgroundColor: proj.color }}
                      />

                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: proj.color }}
                            />
                            {proj.key}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full liquid-recessed text-slate-600 dark:text-slate-300">
                            {proj.status}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                            {proj.name}
                          </h3>
                          {proj.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                              {proj.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 dark:text-slate-400">
                              {proj.completedTaskCount}/{proj.taskCount} tasks
                            </span>
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                              {proj.progress}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-900/10 dark:bg-white/[0.08] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${proj.progress}%`,
                                backgroundColor: proj.color,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-900/6 dark:border-white/[0.07]">
                          <LiquidGlassAvatarGroup
                            users={proj.members}
                            max={4}
                            size="xs"
                          />
                          {proj.dueDate ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <Clock className="w-3 h-3" />
                              {format(new Date(proj.dueDate), "MMM d")}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Open Board →
                            </span>
                          )}
                        </div>
                      </div>
                    </LiquidGlassCard>
                  </Link>
                ))}
              </div>
            )}
          </motion.section>

          {/* 4. MY TASKS + ACTIVITY TIMELINE */}
          <motion.section
            variants={slideUp}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* My Tasks */}
            <div className="lg:col-span-7 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  My Assigned Tasks
                </h2>
                <Link
                  href="/search"
                  className="text-xs font-medium text-violet-500 dark:text-violet-300 hover:underline"
                >
                  Filter all →
                </Link>
              </div>

              <LiquidGlassSurface elevation="surface" className="overflow-hidden">
                {data?.myTasks.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No tasks assigned to you in this workspace yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-900/6 dark:divide-white/[0.07]">
                    {data?.myTasks.slice(0, 8).map((task) => {
                      const isDone =
                        Boolean(task.completedAt) ||
                        task.status.toLowerCase() === "done";
                      const due = task.dueDate ? new Date(task.dueDate) : null;
                      const overdue = Boolean(
                        due && !isDone && isPast(due) && !isToday(due)
                      );

                      return (
                        <div
                          key={task.id}
                          className="p-3.5 sm:px-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => quickToggleDone(task.id, isDone)}
                              aria-label="Toggle task completion"
                              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-all ${
                                isDone
                                  ? "bg-emerald-500 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                                  : "border-slate-400/60 hover:border-violet-400"
                              }`}
                            >
                              {isDone && <Check className="w-3 h-3" />}
                            </button>

                            <span
                              title={task.priority}
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                priorityDot[task.priority] ?? priorityDot.MEDIUM
                              }`}
                            />

                            <button
                              type="button"
                              onClick={() => setActiveTaskId(task.id)}
                              className="min-w-0 text-left cursor-pointer"
                            >
                              <p
                                className={`text-sm font-medium truncate transition-colors ${
                                  isDone
                                    ? "line-through text-slate-400"
                                    : "text-slate-900 dark:text-white group-hover:text-violet-400"
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-mono">{task.project.key}</span> ·{" "}
                                {task.status}
                              </p>
                            </button>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {task.assignees && task.assignees.length > 0 && (
                              <div className="hidden sm:block">
                                <LiquidGlassAvatarGroup
                                  users={task.assignees.map((a) => a.user)}
                                  max={2}
                                  size="xs"
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => setActiveTaskId(task.id)}
                              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg liquid-recessed text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-violet-400 cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3" />
                              Open
                            </button>

                            {due && (
                              <span
                                className={`text-[11px] font-mono ${
                                  overdue
                                    ? "text-rose-500 dark:text-rose-400 font-semibold"
                                    : "text-slate-500 dark:text-slate-400"
                                }`}
                              >
                                {format(due, "MMM d")}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </LiquidGlassSurface>
            </div>

            {/* Activity Timeline */}
            <div className="lg:col-span-5 space-y-3.5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Activity Timeline
              </h2>
              <LiquidGlassCard className="relative">
                {data?.activities.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8">
                    Team updates, task moves, and comments will appear here.
                  </p>
                ) : (
                  <div className="relative space-y-5 before:absolute before:left-[13px] before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-violet-500/40 before:via-white/10 before:to-transparent">
                    {data?.activities.slice(0, 8).map((act) => (
                      <div key={act.id} className="relative flex items-start gap-3.5 pl-0.5">
                        <LiquidGlassAvatar
                          name={act.actor.name}
                          image={act.actor.image}
                          size="sm"
                          className="z-10"
                        />
                        <div className="min-w-0 flex-1 pt-0.5">
                          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                            <strong className="font-semibold text-slate-900 dark:text-white">
                              {act.actor.name}
                            </strong>{" "}
                            {act.action.toLowerCase().replace(/_/g, " ")}
                            {act.task ? (
                              <button
                                type="button"
                                onClick={() => setActiveTaskId(act.task!.id)}
                                className="font-medium text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                              >
                                {" "}
                                &ldquo;{act.task.title}&rdquo;
                              </button>
                            ) : null}
                            {act.project ? ` in ${act.project.name}` : ""}
                          </p>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {formatDistanceToNow(new Date(act.createdAt), {
                              addSuffix: true,
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </LiquidGlassCard>
            </div>
          </motion.section>
        </>
      )}

      {/* Create Workspace Modal */}
      <LiquidGlassModal
        open={createWsOpen}
        onClose={() => setCreateWsOpen(false)}
        title="Create Workspace"
        description="Group your team, projects, and boards in a dedicated spatial workspace."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <LiquidGlassInput
            label="Workspace Name"
            placeholder="Acme Product Engineering"
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            required
          />
          <LiquidGlassTextarea
            label="Description (optional)"
            placeholder="What is this workspace for?"
            value={wsDesc}
            onChange={(e) => setWsDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <LiquidGlassButton
              variant="ghost"
              onClick={() => setCreateWsOpen(false)}
            >
              Cancel
            </LiquidGlassButton>
            <LiquidGlassButton type="submit" loading={creatingWs}>
              Create Workspace
            </LiquidGlassButton>
          </div>
        </form>
      </LiquidGlassModal>

      {/* Create Project Modal */}
      <LiquidGlassModal
        open={createProjOpen}
        onClose={() => setCreateProjOpen(false)}
        title="Create Project"
        description={`Create a new project inside ${activeWs?.name ?? "workspace"}.`}
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <LiquidGlassInput
            label="Project Name"
            placeholder="Q4 Spatial Release"
            value={projName}
            onChange={(e) => setProjName(e.target.value)}
            required
          />
          <LiquidGlassTextarea
            label="Description (optional)"
            placeholder="Goals, deliverables, and key milestones..."
            value={projDesc}
            onChange={(e) => setProjDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <LiquidGlassButton
              variant="ghost"
              onClick={() => setCreateProjOpen(false)}
            >
              Cancel
            </LiquidGlassButton>
            <LiquidGlassButton type="submit" loading={creatingProj}>
              Create Project
            </LiquidGlassButton>
          </div>
        </form>
      </LiquidGlassModal>
    </motion.div>
  );
}
