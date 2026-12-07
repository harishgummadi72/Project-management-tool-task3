"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format, formatDistanceToNow, isPast, isToday } from "date-fns";
import {
  Activity as ActivityIcon,
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  MailCheck,
  MessageSquare,
  Plus,
  Users,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { useSocket } from "@/components/providers/AppProviders";
import { slideUp, staggerContainer } from "@/lib/motion";
import { GlassAvatar, GlassAvatarGroup } from "@/components/glass/GlassAvatar";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/glass/GlassInput";
import { GlassModal } from "@/components/glass/GlassModal";

interface DashboardResponse {
  workspaces: { id: string; name: string; role: string }[];
  activeWorkspace: { id: string; name: string; description: string | null; role: string } | null;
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

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveWorkspaceId, setActiveTaskId } = useAppStore();
  const { connected } = useSocket();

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
      toast.success(currentlyDone ? "Marked pending" : "Task completed");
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

  const statCards = [
    {
      label: "Total Projects",
      value: data?.stats.totalProjects ?? 0,
      icon: FolderKanban,
      color: "text-indigo-500",
    },
    {
      label: "Active Projects",
      value: data?.stats.activeProjects ?? 0,
      icon: Briefcase,
      color: "text-blue-500",
    },
    {
      label: "Assigned Tasks",
      value: data?.stats.totalAssignedTasks ?? 0,
      icon: Clock,
      color: "text-violet-500",
    },
    {
      label: "Completed Tasks",
      value: data?.stats.completedTasks ?? 0,
      icon: CheckCircle2,
      color: "text-emerald-500",
    },
    {
      label: "Pending Tasks",
      value: data?.stats.pendingTasks ?? 0,
      icon: Calendar,
      color: "text-amber-500",
    },
    {
      label: "Overdue Tasks",
      value: data?.stats.overdueTasks ?? 0,
      icon: AlertTriangle,
      color: "text-red-500",
    },
  ];

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-7xl space-y-6"
    >
      {/* Welcome Banner */}
      <motion.div variants={slideUp}>
        <GlassCard variant="highlight" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user && (
              <GlassAvatar name={user.name} image={user.image} size="xl" />
            )}
            <div>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
                {format(new Date(), "EEEE, MMMM d, yyyy")}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                Welcome back{user ? `, ${user.name.split(" ")[0]}` : ""}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                {activeWs
                  ? `Active workspace: ${activeWs.name} (${activeWs.role})`
                  : "Create or join a workspace to start organizing projects."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => setCreateWsOpen(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              New Workspace
            </GlassButton>
            {activeWs && (
              <GlassButton
                size="sm"
                onClick={() => setCreateProjOpen(true)}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                New Group Project
              </GlassButton>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Prominent Collaboration Quick Hub */}
      {activeWs && (
        <motion.div
          variants={slideUp}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <GlassCard
            padding="sm"
            hoverable
            onClick={() =>
              data?.recentProjects[0]
                ? router.push(`/projects/${data.recentProjects[0].id}`)
                : setCreateProjOpen(true)
            }
            className="cursor-pointer flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
              <FolderKanban className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Project Kanban Boards
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {data?.recentProjects[0]
                  ? `Open ${data.recentProjects[0].name}`
                  : "Create your first board"}
              </p>
            </div>
          </GlassCard>

          <GlassCard
            padding="sm"
            hoverable
            onClick={() => router.push(`/workspaces/${activeWs.id}`)}
            className="cursor-pointer flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Group Members & Invites
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Invite teammates & set roles
              </p>
            </div>
          </GlassCard>

          <GlassCard
            padding="sm"
            hoverable
            onClick={() => {
              if (data?.myTasks[0]) setActiveTaskId(data.myTasks[0].id);
              else if (data?.recentProjects[0])
                router.push(`/projects/${data.recentProjects[0].id}`);
            }}
            className="cursor-pointer flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Task Assign & Comments
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Click any task to assign or @mention
              </p>
            </div>
          </GlassCard>

          <GlassCard
            padding="sm"
            hoverable
            onClick={() => router.push("/notifications")}
            className="cursor-pointer flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              {connected ? (
                <Wifi className="w-4 h-4" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {connected ? "WebSocket Sync Live" : "Notifications Center"}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Real-time alerts & board updates
              </p>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Pending Invitations Banner */}
      {(pendingInvites?.invitations?.length ?? 0) > 0 && (
        <GlassCard className="border-indigo-500/40 bg-indigo-500/[0.07] space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <MailCheck className="w-4 h-4 text-indigo-500" />
            Pending Workspace Invitations
          </div>
          <div className="space-y-2">
            {pendingInvites!.invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl glass-surface"
              >
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  <strong>{inv.invitedBy.name}</strong> invited you to{" "}
                  <strong>{inv.workspace.name}</strong> as {inv.role}
                </p>
                <div className="flex gap-2">
                  <GlassButton
                    size="xs"
                    onClick={() => respondInvitation(inv.id, "accept")}
                  >
                    Accept
                  </GlassButton>
                  <GlassButton
                    size="xs"
                    variant="secondary"
                    onClick={() => respondInvitation(inv.id, "reject")}
                  >
                    Decline
                  </GlassButton>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Statistics Grid */}
      <motion.div
        variants={slideUp}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5"
      >
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <GlassCard key={s.label} padding="sm" hoverable>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {s.label}
                </span>
                <Icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                {isLoading ? "—" : s.value}
              </p>
            </GlassCard>
          );
        })}
      </motion.div>

      {/* Main Content Grid */}
      {!activeWs && !isLoading ? (
        <GlassCard padding="lg" className="text-center space-y-4">
          <Briefcase className="w-10 h-10 text-indigo-500 mx-auto" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Create your first workspace
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Workspaces keep your projects, boards, teammates, and analytics organized together.
          </p>
          <GlassButton onClick={() => setCreateWsOpen(true)}>
            Create Workspace
          </GlassButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Projects */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Projects
              </h2>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:underline"
              >
                All projects <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {data?.recentProjects.length === 0 ? (
              <GlassCard className="text-center py-8 space-y-3">
                <p className="text-sm text-slate-500">
                  No projects in {activeWs?.name} yet.
                </p>
                <GlassButton size="sm" onClick={() => setCreateProjOpen(true)}>
                  Create First Project
                </GlassButton>
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data?.recentProjects.map((proj) => (
                  <Link key={proj.id} href={`/projects/${proj.id}`}>
                    <GlassCard hoverable className="h-full flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-semibold text-white"
                            style={{ backgroundColor: proj.color }}
                          >
                            {proj.key}
                          </span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full glass-surface text-slate-600 dark:text-slate-300">
                            {proj.status}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-2.5">
                          {proj.name}
                        </h3>
                        <div className="mt-3 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              {proj.completedTaskCount}/{proj.taskCount} tasks done
                            </span>
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {proj.progress}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${proj.progress}%`,
                                backgroundColor: proj.color,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-900/6 dark:border-white/8">
                        <GlassAvatarGroup users={proj.members} max={3} size="xs" />
                        {proj.dueDate && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Due {format(new Date(proj.dueDate), "MMM d")}
                          </span>
                        )}
                      </div>
                    </GlassCard>
                  </Link>
                ))}
              </div>
            )}

            {/* My Tasks */}
            <div className="pt-2 space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                My Assigned Tasks
              </h2>
              <GlassCard padding="none" className="divide-y divide-slate-900/6 dark:divide-white/8">
                {data?.myTasks.length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-500">
                    No tasks assigned to you in this workspace.
                  </p>
                ) : (
                  data?.myTasks.slice(0, 8).map((task) => {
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
                        className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => quickToggleDone(task.id, isDone)}
                            aria-label="Toggle task completion"
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isDone
                                ? "bg-emerald-500 border-emerald-500 text-white"
                                : "border-slate-400 hover:border-indigo-500"
                            }`}
                          >
                            {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTaskId(task.id)}
                            className="min-w-0 text-left cursor-pointer"
                          >
                            <p
                              className={`text-sm font-medium truncate ${
                                isDone
                                  ? "line-through text-slate-400"
                                  : "text-slate-900 dark:text-white"
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {task.project.key} · {task.status}
                            </p>
                          </button>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveTaskId(task.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg glass-surface text-indigo-600 dark:text-indigo-300 hover:border-indigo-400/50 cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3" />
                            Comment / Assign
                          </button>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full glass-surface">
                            {task.priority}
                          </span>
                          {due && (
                            <span
                              className={`text-[11px] ${
                                overdue ? "text-red-500 font-semibold" : "text-slate-500"
                              }`}
                            >
                              {format(due, "MMM d")}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </GlassCard>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ActivityIcon className="w-4 h-4 text-indigo-500" />
              Team Activity
            </h2>
            <GlassCard className="space-y-4">
              {data?.activities.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  Recent project updates and comments will appear here.
                </p>
              ) : (
                data?.activities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <GlassAvatar
                      name={act.actor.name}
                      image={act.actor.image}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        <strong>{act.actor.name}</strong>{" "}
                        {act.action.toLowerCase().replace(/_/g, " ")}
                        {act.task ? ` "${act.task.title}"` : ""}
                        {act.project ? ` in ${act.project.name}` : ""}
                      </p>
                      <span className="text-[10px] text-slate-500">
                        {formatDistanceToNow(new Date(act.createdAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {/* Create Workspace Modal */}
      <GlassModal
        open={createWsOpen}
        onClose={() => setCreateWsOpen(false)}
        title="Create Workspace"
        description="Group your team, projects, and boards in a dedicated workspace."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <GlassInput
            label="Workspace Name"
            placeholder="Acme Product Engineering"
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description (optional)"
            placeholder="What is this workspace for?"
            value={wsDesc}
            onChange={(e) => setWsDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setCreateWsOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" loading={creatingWs}>
              Create Workspace
            </GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Create Project Modal */}
      <GlassModal
        open={createProjOpen}
        onClose={() => setCreateProjOpen(false)}
        title="Create Project"
        description={`Create a new project inside ${activeWs?.name ?? "workspace"}.`}
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <GlassInput
            label="Project Name"
            placeholder="Q4 Mobile Launch"
            value={projName}
            onChange={(e) => setProjName(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description (optional)"
            placeholder="Goals, deliverables, and key milestones..."
            value={projDesc}
            onChange={(e) => setProjDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setCreateProjOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" loading={creatingProj}>
              Create Project
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </motion.div>
  );
}
