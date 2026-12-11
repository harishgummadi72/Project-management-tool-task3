"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  GanttChart,
  Kanban,
  List,
  Plus,
  Search,
  Settings,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { useSocket } from "@/components/providers/AppProviders";
import { GlassAvatar, GlassAvatarGroup } from "@/components/glass/GlassAvatar";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/GlassInput";
import { GlassModal } from "@/components/glass/GlassModal";
import {
  KanbanBoard,
  type BoardColumnData,
  type BoardTaskData,
} from "@/components/project/KanbanBoard";

interface ProjectDetailResponse {
  project: {
    id: string;
    workspaceId: string;
    name: string;
    key: string;
    description: string | null;
    status: "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
    color: string;
    startDate: string | null;
    dueDate: string | null;
    progress: number;
    currentUserRole: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
    workspace: {
      id: string;
      name: string;
      members: {
        user: { id: string; name: string; email: string; image: string | null };
      }[];
    };
    members: {
      id: string;
      role: string;
      user: { id: string; name: string; email: string; image: string | null };
    }[];
    labels: { id: string; name: string; color: string }[];
    boards: { id: string; name: string; columns: BoardColumnData[] }[];
    tasks: BoardTaskData[];
  };
}

type ViewMode = "board" | "list" | "calendar" | "timeline";

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const { setActiveTaskId } = useAppStore();
  const seenEventsRef = useRef<Set<string>>(new Set());

  const [view, setView] = useState<ViewMode>("board");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"position" | "dueDate" | "priority" | "title">("position");

  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskColId, setNewTaskColId] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("MEDIUM");
  const [newTaskDue, setNewTaskDue] = useState("");
  const [newTaskAssignees, setNewTaskAssignees] = useState<string[]>([]);

  const [membersOpen, setMembersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState("ACTIVE");
  const [editDue, setEditDue] = useState("");

  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const { data, isLoading } = useQuery<ProjectDetailResponse>({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`);
      if (!res.ok) throw new Error("Failed to load project");
      return res.json();
    },
  });

  const project = data?.project;
  const board = project?.boards[0];
  const columns = board?.columns ?? [];
  const defaultTaskColumnId = columns[1]?.id ?? columns[0]?.id ?? "";
  const canEdit =
    project?.currentUserRole === "OWNER" ||
    project?.currentUserRole === "ADMIN" ||
    project?.currentUserRole === "MEMBER";
  const canAdmin =
    project?.currentUserRole === "OWNER" ||
    project?.currentUserRole === "ADMIN";

  useEffect(() => {
    const t = searchParams.get("task");
    if (t) setActiveTaskId(t);
  }, [searchParams, setActiveTaskId]);

  useEffect(() => {
    if (project?.id) {
      // Reset the settings draft when the fetched project record changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditName(project.name);
      setEditDesc(project.description ?? "");
      setEditStatus(project.status);
      setEditDue(
        project.dueDate ? format(new Date(project.dueDate), "yyyy-MM-dd") : ""
      );
    }
  }, [project?.id, project?.name, project?.description, project?.status, project?.dueDate]);

  // Real-time Socket.IO subscription
  useEffect(() => {
    if (!socket || !projectId) return;
    socket.emit("join:project", projectId);

    const onSync = (envelope: { eventId?: string }) => {
      if (envelope?.eventId) {
        if (seenEventsRef.current.has(envelope.eventId)) return;
        seenEventsRef.current.add(envelope.eventId);
      }
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    };

    socket.on("task:created", onSync);
    socket.on("task:updated", onSync);
    socket.on("task:deleted", onSync);
    socket.on("task:moved", onSync);
    socket.on("column:updated", onSync);
    socket.on("comment:created", onSync);

    return () => {
      socket.emit("leave:project", projectId);
      socket.off("task:created", onSync);
      socket.off("task:updated", onSync);
      socket.off("task:deleted", onSync);
      socket.off("task:moved", onSync);
      socket.off("column:updated", onSync);
      socket.off("comment:created", onSync);
    };
  }, [socket, projectId, queryClient]);

  const filteredTasks = useMemo(() => {
    const raw = project?.tasks ?? [];
    const q = searchQuery.trim().toLowerCase();
    const priorityWeight: Record<string, number> = {
      URGENT: 4,
      HIGH: 3,
      MEDIUM: 2,
      LOW: 1,
    };

    return raw
      .filter((t) => {
        if (q && !t.title.toLowerCase().includes(q)) return false;
        if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
        if (
          assigneeFilter !== "ALL" &&
          !t.assignees?.some((a) => a.user.id === assigneeFilter)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "dueDate") {
          const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return da - db;
        }
        if (sortBy === "priority") {
          return (priorityWeight[b.priority] ?? 0) - (priorityWeight[a.priority] ?? 0);
        }
        if (sortBy === "title") {
          return a.title.localeCompare(b.title);
        }
        return a.position - b.position;
      });
  }, [project?.tasks, searchQuery, priorityFilter, assigneeFilter, sortBy]);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    const columnId = newTaskColId || defaultTaskColumnId;
    if (!newTaskTitle.trim() || !columnId) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        columnId,
        title: newTaskTitle.trim(),
        description: newTaskDesc || null,
        priority: newTaskPriority,
        dueDate: newTaskDue
          ? new Date(`${newTaskDue}T17:00:00.000Z`).toISOString()
          : null,
        assigneeIds: newTaskAssignees,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Failed to create task");
      return;
    }
    toast.success("Task created");
    setCreateTaskOpen(false);
    setNewTaskTitle("");
    setNewTaskDesc("");
    setNewTaskDue("");
    setNewTaskAssignees([]);
    queryClient.invalidateQueries({ queryKey: ["project", projectId] });
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        description: editDesc,
        status: editStatus,
        dueDate: editDue ? new Date(`${editDue}T17:00:00.000Z`).toISOString() : null,
      }),
    });
    if (res.ok) {
      toast.success("Project updated");
      setSettingsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    } else {
      const d = await res.json();
      toast.error(d.error || "Update failed");
    }
  }

  async function handleDeleteProject() {
    if (!confirm("Delete this project and all its tasks permanently?")) return;
    const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Project deleted");
      router.push("/projects");
    }
  }

  async function addMemberToProject(userId: string) {
    const res = await fetch(`/api/projects/${projectId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role: "MEMBER" }),
    });
    if (res.ok) {
      toast.success("Member added to project");
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    }
  }

  async function removeMemberFromProject(userId: string) {
    const res = await fetch(`/api/projects/${projectId}/members/${userId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Member removed");
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    }
  }

  if (isLoading || !project) {
    return (
      <GlassCard className="p-10 text-center text-sm text-slate-500">
        Loading project workspace...
      </GlassCard>
    );
  }

  const projectMemberIds = new Set(project.members.map((m) => m.user.id));
  const addableWsMembers = project.workspace.members.filter(
    (m) => !projectMemberIds.has(m.user.id)
  );

  // Calendar month cells
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const calendarDays = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(monthEnd),
  });

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      {/* Project Header */}
      <GlassCard padding="sm" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="px-2 py-0.5 rounded-lg text-[11px] font-mono font-semibold text-white"
                style={{ backgroundColor: project.color }}
              >
                {project.key}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {project.name}
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full glass-surface">
                {project.status}
              </span>
              <span className="text-xs text-slate-500">
                {project.progress}% complete
              </span>
            </div>
            {project.description && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {project.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Real-Time WebSocket Sync
            </span>
            <GlassAvatarGroup
              users={project.members.map((m) => m.user)}
              max={4}
              size="sm"
            />
            {canAdmin && (
              <>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => setMembersOpen(true)}
                  icon={<Users className="w-3.5 h-3.5" />}
                >
                  Group Members ({project.members.length})
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => setSettingsOpen(true)}
                  icon={<Settings className="w-3.5 h-3.5" />}
                >
                  Settings
                </GlassButton>
              </>
            )}
            {canEdit && (
              <GlassButton
                size="sm"
                onClick={() => setCreateTaskOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                New Task
              </GlassButton>
            )}
          </div>
        </div>

        {/* View Switcher & Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-slate-900/8 dark:border-white/10">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl glass-surface self-start">
            {(
              [
                { id: "board", label: "Board", icon: Kanban },
                { id: "list", label: "List", icon: List },
                { id: "calendar", label: "Calendar", icon: CalendarIcon },
                { id: "timeline", label: "Timeline", icon: GanttChart },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    view === tab.id
                      ? "bg-indigo-500 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <GlassInput
              placeholder="Filter tasks..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 text-xs w-44 sm:w-52"
            />
            <GlassSelect
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="h-9 text-xs"
            >
              <option value="ALL" className="bg-slate-900 text-white">All Priorities</option>
              <option value="URGENT" className="bg-slate-900 text-white">Urgent</option>
              <option value="HIGH" className="bg-slate-900 text-white">High</option>
              <option value="MEDIUM" className="bg-slate-900 text-white">Medium</option>
              <option value="LOW" className="bg-slate-900 text-white">Low</option>
            </GlassSelect>
            <GlassSelect
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="h-9 text-xs"
            >
              <option value="ALL" className="bg-slate-900 text-white">All Assignees</option>
              {project.members.map((m) => (
                <option
                  key={m.user.id}
                  value={m.user.id}
                  className="bg-slate-900 text-white"
                >
                  {m.user.name}
                </option>
              ))}
            </GlassSelect>
            <GlassSelect
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 text-xs"
            >
              <option value="position" className="bg-slate-900 text-white">Board Order</option>
              <option value="dueDate" className="bg-slate-900 text-white">Due Date</option>
              <option value="priority" className="bg-slate-900 text-white">Priority</option>
              <option value="title" className="bg-slate-900 text-white">Alphabetical</option>
            </GlassSelect>
          </div>
        </div>
      </GlassCard>

      {/* BOARD VIEW */}
      {view === "board" && board && (
        <KanbanBoard
          boardId={board.id}
          projectId={project.id}
          columns={columns}
          tasks={filteredTasks}
          canEdit={canEdit}
          onMutated={() => queryClient.invalidateQueries({ queryKey: ["project", projectId] })}
        />
      )}

      {/* LIST VIEW */}
      {view === "list" && (
        <GlassCard padding="none" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-900/8 dark:border-white/10 text-xs text-slate-500">
                <th className="p-3.5 font-semibold">Task</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold">Priority</th>
                <th className="p-3.5 font-semibold">Assignees</th>
                <th className="p-3.5 font-semibold">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/8">
              {filteredTasks.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setActiveTaskId(t.id)}
                  className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] cursor-pointer"
                >
                  <td className="p-3.5 font-medium text-slate-900 dark:text-white">
                    {t.title}
                  </td>
                  <td className="p-3.5 text-xs">{t.status}</td>
                  <td className="p-3.5 text-xs">{t.priority}</td>
                  <td className="p-3.5">
                    <GlassAvatarGroup
                      users={(t.assignees ?? []).map((a) => a.user)}
                      size="xs"
                    />
                  </td>
                  <td className="p-3.5 text-xs text-slate-500">
                    {t.dueDate ? format(new Date(t.dueDate), "MMM d, yyyy") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}

      {/* CALENDAR VIEW */}
      {view === "calendar" && (
        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {format(calendarMonth, "MMMM yyyy")}
            </h2>
            <div className="flex gap-1.5">
              <GlassButton
                size="xs"
                variant="secondary"
                onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
                icon={<ChevronLeft className="w-3.5 h-3.5" />}
              />
              <GlassButton
                size="xs"
                variant="secondary"
                onClick={() => setCalendarMonth(new Date())}
              >
                Today
              </GlassButton>
              <GlassButton
                size="xs"
                variant="secondary"
                onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
                icon={<ChevronRight className="w-3.5 h-3.5" />}
              />
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-slate-500">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day) => {
              const dayTasks = filteredTasks.filter(
                (t) => t.dueDate && isSameDay(new Date(t.dueDate), day)
              );
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[88px] rounded-2xl p-2 border ${
                    isSameMonth(day, calendarMonth)
                      ? "glass-surface"
                      : "opacity-40 border-transparent"
                  }`}
                >
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {format(day, "d")}
                  </p>
                  <div className="space-y-1">
                    {dayTasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTaskId(t.id)}
                        className="w-full text-left px-1.5 py-0.5 rounded-md bg-indigo-500/20 text-[10px] font-medium text-indigo-700 dark:text-indigo-200 truncate cursor-pointer"
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* TIMELINE VIEW */}
      {view === "timeline" && (
        <GlassCard className="space-y-4 overflow-x-auto">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Project Schedule Timeline
          </h2>
          <div className="space-y-2.5 min-w-[600px]">
            {filteredTasks.map((t) => {
              const start = t.startDate
                ? new Date(t.startDate)
                : t.createdAt
                ? new Date(t.createdAt)
                : new Date();
              const end = t.dueDate
                ? new Date(t.dueDate)
                : new Date(start.getTime() + 3 * 86400000);
              const colIndex = Math.max(
                0,
                columns.findIndex((c) => c.id === t.columnId)
              );
              const leftPct = Math.min(72, colIndex * 16);
              const widthPct = 28;
              return (
                <div
                  key={t.id}
                  onClick={() => setActiveTaskId(t.id)}
                  className="grid grid-cols-12 items-center gap-3 p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <div className="col-span-4 truncate text-xs font-medium text-slate-900 dark:text-white">
                    {t.title}
                  </div>
                  <div className="col-span-8 h-7 rounded-xl bg-slate-900/6 dark:bg-white/6 relative overflow-hidden">
                    <div
                      className="absolute top-1 bottom-1 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-[10px] px-2 flex items-center justify-between shadow-sm"
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    >
                      <span className="truncate">{t.status}</span>
                      <span className="opacity-85 ml-1">
                        {format(end, "MMM d")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Create Task Modal */}
      <GlassModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        title="Create Task"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <GlassInput
            label="Task Title"
            placeholder="Design responsive Kanban card"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description"
            placeholder="Task details..."
            value={newTaskDesc}
            onChange={(e) => setNewTaskDesc(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <GlassSelect
              label="Column"
              value={newTaskColId || defaultTaskColumnId}
              onChange={(e) => setNewTaskColId(e.target.value)}
            >
              {columns.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                  {c.name}
                </option>
              ))}
            </GlassSelect>
            <GlassSelect
              label="Priority"
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value)}
            >
              <option value="LOW" className="bg-slate-900 text-white">Low</option>
              <option value="MEDIUM" className="bg-slate-900 text-white">Medium</option>
              <option value="HIGH" className="bg-slate-900 text-white">High</option>
              <option value="URGENT" className="bg-slate-900 text-white">Urgent</option>
            </GlassSelect>
            <GlassInput
              label="Due Date"
              type="date"
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Assignees
            </p>
            <div className="flex flex-wrap gap-2">
              {project.members.map((m) => {
                const selected = newTaskAssignees.includes(m.user.id);
                return (
                  <button
                    key={m.user.id}
                    type="button"
                    onClick={() =>
                      setNewTaskAssignees((prev) =>
                        selected
                          ? prev.filter((id) => id !== m.user.id)
                          : [...prev, m.user.id]
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs border cursor-pointer ${
                      selected
                        ? "bg-indigo-500/20 border-indigo-500 text-indigo-600 dark:text-indigo-200"
                        : "glass-surface"
                    }`}
                  >
                    <GlassAvatar name={m.user.name} size="xs" />
                    {m.user.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setCreateTaskOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit">Create Task</GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Project Members Modal */}
      <GlassModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        title="Project Members"
        description="Manage who can view and collaborate on this project."
      >
        <div className="space-y-4">
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {project.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between p-2.5 rounded-xl glass-surface"
              >
                <div className="flex items-center gap-2.5">
                  <GlassAvatar name={m.user.name} image={m.user.image} size="sm" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {m.user.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{m.user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-indigo-500">
                    {m.role}
                  </span>
                  {m.role !== "OWNER" && (
                    <button
                      type="button"
                      onClick={() => removeMemberFromProject(m.user.id)}
                      className="p-1 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {addableWsMembers.length > 0 && (
            <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                Add Workspace Members
              </p>
              <div className="space-y-1.5">
                {addableWsMembers.map((m) => (
                  <div
                    key={m.user.id}
                    className="flex items-center justify-between p-2 rounded-xl glass-surface text-xs"
                  >
                    <span>{m.user.name}</span>
                    <GlassButton
                      size="xs"
                      onClick={() => addMemberToProject(m.user.id)}
                      icon={<UserPlus className="w-3 h-3" />}
                    >
                      Add
                    </GlassButton>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </GlassModal>

      {/* Project Settings Modal */}
      <GlassModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Project Settings"
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          <GlassInput
            label="Project Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description"
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassSelect
              label="Status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
            >
              <option value="PLANNING" className="bg-slate-900 text-white">Planning</option>
              <option value="ACTIVE" className="bg-slate-900 text-white">Active</option>
              <option value="ON_HOLD" className="bg-slate-900 text-white">On Hold</option>
              <option value="COMPLETED" className="bg-slate-900 text-white">Completed</option>
              <option value="ARCHIVED" className="bg-slate-900 text-white">Archived</option>
            </GlassSelect>
            <GlassInput
              label="Due Date"
              type="date"
              value={editDue}
              onChange={(e) => setEditDue(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <GlassButton
              variant="danger"
              size="sm"
              onClick={handleDeleteProject}
              icon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Delete Project
            </GlassButton>
            <div className="flex gap-2">
              <GlassButton variant="ghost" onClick={() => setSettingsOpen(false)}>
                Cancel
              </GlassButton>
              <GlassButton type="submit">Save Changes</GlassButton>
            </div>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
