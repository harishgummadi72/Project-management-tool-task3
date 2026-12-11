"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  Archive,
  Clock,
  FolderKanban,
  LayoutGrid,
  List as ListIcon,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { maskHeadingReveal, slideUp, staggerContainer } from "@/lib/motion";
import {
  LiquidGlassAvatarGroup,
  LiquidGlassButton,
  LiquidGlassCard,
  LiquidGlassInput,
  LiquidGlassModal,
  LiquidGlassSelect,
  LiquidGlassSurface,
  LiquidGlassTextarea,
} from "@/components/liquid";

interface ProjectItem {
  id: string;
  name: string;
  key: string;
  description: string | null;
  status: string;
  color: string;
  isArchived: boolean;
  dueDate: string | null;
  progress: number;
  taskCount: number;
  completedTaskCount: number;
  members: { id: string; name: string; image: string | null }[];
}

export default function ProjectsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAppStore();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#8b5cf6");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery<{ projects: ProjectItem[] }>({
    queryKey: ["projects", activeWorkspaceId, showArchived],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (activeWorkspaceId) params.set("workspaceId", activeWorkspaceId);
      if (showArchived) params.set("archived", "true");
      const res = await fetch(`/api/projects?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load projects");
      return res.json();
    },
  });

  const projects = useMemo(() => {
    const raw = data?.projects ?? [];
    const q = searchQuery.trim().toLowerCase();
    return raw.filter((p) => {
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.key.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      return true;
    });
  }, [data?.projects, searchQuery, statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId) {
      toast.error("Please select or create a workspace first");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          name,
          description: description || null,
          color,
          dueDate: dueDate
            ? new Date(`${dueDate}T17:00:00.000Z`).toISOString()
            : null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Failed to create project");
        return;
      }
      toast.success("Project created");
      setModalOpen(false);
      setName("");
      setDescription("");
      setDueDate("");
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      router.push(`/projects/${d.project.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleArchive(e: React.MouseEvent, project: ProjectItem) {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !project.isArchived }),
    });
    if (res.ok) {
      toast.success(project.isArchived ? "Project restored" : "Project archived");
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    } else {
      const d = await res.json();
      toast.error(d.error || "Unable to update project");
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-7xl space-y-6"
    >
      {/* Editorial Header */}
      <motion.div
        variants={slideUp}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1"
      >
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-500 dark:text-violet-300">
            Project Gallery
          </p>
          <motion.h1
            variants={maskHeadingReveal}
            className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            Projects
          </motion.h1>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Open any project to collaborate across Kanban Board, List, Calendar, and Timeline views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-xl liquid-recessed">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-violet-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-white"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-violet-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-white"
              }`}
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>

          <LiquidGlassButton
            variant="secondary"
            size="sm"
            onClick={() => setShowArchived((v) => !v)}
          >
            {showArchived ? "Hide Archived" : "Show Archived"}
          </LiquidGlassButton>

          <LiquidGlassButton
            size="sm"
            onClick={() => setModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            New Project
          </LiquidGlassButton>
        </div>
      </motion.div>

      {/* Search & Status Filters */}
      <LiquidGlassSurface elevation="surface" className="p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <LiquidGlassInput
          placeholder="Search projects by name or key..."
          leftIcon={<Search className="w-4 h-4 text-violet-400" />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          containerClassName="sm:w-72"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {["ALL", "ACTIVE", "PLANNING", "ON_HOLD", "COMPLETED"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-violet-500 text-white shadow-sm"
                  : "liquid-recessed text-slate-600 dark:text-slate-300 hover:text-white"
              }`}
            >
              {st === "ALL" ? "All" : st.replace("_", " ")}
            </button>
          ))}
        </div>
      </LiquidGlassSurface>

      {/* Gallery / List */}
      {isLoading ? (
        <LiquidGlassCard className="p-10 text-center text-sm text-slate-500">
          Loading projects...
        </LiquidGlassCard>
      ) : projects.length === 0 ? (
        <LiquidGlassCard className="p-12 text-center space-y-3">
          <FolderKanban className="w-10 h-10 text-violet-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            No matching projects
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Create a new project or adjust your search/status filters.
          </p>
          <LiquidGlassButton onClick={() => setModalOpen(true)}>
            Create Project
          </LiquidGlassButton>
        </LiquidGlassCard>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`}>
              <LiquidGlassCard
                hoverable
                className="h-full flex flex-col justify-between gap-4 relative"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-[2.5px] opacity-85"
                  style={{ backgroundColor: p.color }}
                />

                <div className="pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      {p.key}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full liquid-recessed">
                        {p.status}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleArchive(e, p)}
                        title={p.isArchived ? "Restore" : "Archive"}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-amber-400 cursor-pointer"
                      >
                        {p.isArchived ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-3">
                    {p.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {p.description || "No description provided."}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-900/6 dark:border-white/[0.08]">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        {p.completedTaskCount}/{p.taskCount} tasks completed
                      </span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {p.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-900/10 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <LiquidGlassAvatarGroup users={p.members} max={4} size="xs" />
                    {p.dueDate && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Clock className="w-3 h-3" />
                        {format(new Date(p.dueDate), "MMM d")}
                      </span>
                    )}
                  </div>
                </div>
              </LiquidGlassCard>
            </Link>
          ))}
        </div>
      ) : (
        <LiquidGlassSurface elevation="surface" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="p-4 font-semibold">Project</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Progress</th>
                <th className="p-4 font-semibold">Members</th>
                <th className="p-4 font-semibold">Deadline</th>
                <th className="p-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {projects.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => router.push(`/projects/${p.id}`)}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {p.name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          {p.key}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs">{p.status}</td>
                  <td className="p-4 w-44">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                        />
                      </div>
                      <span className="text-xs font-mono">{p.progress}%</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <LiquidGlassAvatarGroup users={p.members} max={3} size="xs" />
                  </td>
                  <td className="p-4 text-xs text-slate-400">
                    {p.dueDate ? format(new Date(p.dueDate), "MMM d, yyyy") : "—"}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => toggleArchive(e, p)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-amber-400 cursor-pointer"
                    >
                      {p.isArchived ? (
                        <RotateCcw className="w-4 h-4" />
                      ) : (
                        <Archive className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </LiquidGlassSurface>
      )}

      <LiquidGlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Project"
        description="Includes a spatial Kanban board with Backlog, To Do, In Progress, In Review, and Done columns."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <LiquidGlassInput
            label="Project Name"
            placeholder="Next-Gen Release"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <LiquidGlassTextarea
            label="Description"
            placeholder="Describe project goals..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <LiquidGlassSelect
              label="Accent Color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            >
              <option value="#8b5cf6" className="bg-slate-900 text-white">Electric Violet</option>
              <option value="#6366f1" className="bg-slate-900 text-white">Indigo</option>
              <option value="#38bdf8" className="bg-slate-900 text-white">Sky Blue</option>
              <option value="#10b981" className="bg-slate-900 text-white">Emerald</option>
              <option value="#f59e0b" className="bg-slate-900 text-white">Amber</option>
            </LiquidGlassSelect>
            <LiquidGlassInput
              label="Target Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <LiquidGlassButton variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </LiquidGlassButton>
            <LiquidGlassButton type="submit" loading={submitting}>
              Create Project
            </LiquidGlassButton>
          </div>
        </form>
      </LiquidGlassModal>
    </motion.div>
  );
}
