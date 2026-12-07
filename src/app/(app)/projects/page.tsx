"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Archive, FolderKanban, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { GlassAvatarGroup } from "@/components/glass/GlassAvatar";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/GlassInput";
import { GlassModal } from "@/components/glass/GlassModal";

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

  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#6366f1");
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
          dueDate: dueDate ? new Date(`${dueDate}T17:00:00.000Z`).toISOString() : null,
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

  const projects = data?.projects ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Projects
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Open any project to collaborate across Board, List, Calendar, and Timeline views.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => setShowArchived((v) => !v)}
          >
            {showArchived ? "Hide Archived" : "Show Archived"}
          </GlassButton>
          <GlassButton
            size="sm"
            onClick={() => setModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            New Project
          </GlassButton>
        </div>
      </div>

      {isLoading ? (
        <GlassCard className="p-8 text-center text-sm text-slate-500">
          Loading projects...
        </GlassCard>
      ) : projects.length === 0 ? (
        <GlassCard className="p-10 text-center space-y-3">
          <FolderKanban className="w-10 h-10 text-indigo-500 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            No projects yet
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Create your first project to unlock Kanban boards, task assignments, and live collaboration.
          </p>
          <GlassButton onClick={() => setModalOpen(true)}>Create Project</GlassButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`}>
              <GlassCard hoverable className="h-full flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-semibold text-white"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.key}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full glass-surface">
                        {p.status}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleArchive(e, p)}
                        title={p.isArchived ? "Restore" : "Archive"}
                        className="p-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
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
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {p.description || "No description"}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-900/6 dark:border-white/8">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>
                        {p.completedTaskCount}/{p.taskCount} tasks completed
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {p.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <GlassAvatarGroup users={p.members} max={4} size="xs" />
                    {p.dueDate && (
                      <span className="text-[11px] text-slate-500">
                        Due {format(new Date(p.dueDate), "MMM d")}
                      </span>
                    )}
                  </div>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      )}

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Project"
        description="Includes a default Kanban board with Backlog, To Do, In Progress, In Review, and Done columns."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <GlassInput
            label="Project Name"
            placeholder="Next-Gen Release"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description"
            placeholder="Describe project goals..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassSelect
              label="Accent Color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            >
              <option value="#6366f1" className="bg-slate-900 text-white">Indigo</option>
              <option value="#8b5cf6" className="bg-slate-900 text-white">Violet</option>
              <option value="#3b82f6" className="bg-slate-900 text-white">Blue</option>
              <option value="#10b981" className="bg-slate-900 text-white">Emerald</option>
              <option value="#f59e0b" className="bg-slate-900 text-white">Amber</option>
            </GlassSelect>
            <GlassInput
              label="Target Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" loading={submitting}>
              Create Project
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
