"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Briefcase, FolderKanban, Plus, RotateCcw, Users } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/glass/GlassInput";
import { GlassModal } from "@/components/glass/GlassModal";

interface WorkspaceListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isArchived: boolean;
  role: string;
  _count: { members: number; projects: number };
}

export default function WorkspacesPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveWorkspaceId } = useAppStore();

  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery<{ workspaces: WorkspaceListItem[] }>({
    queryKey: ["workspaces", showArchived],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces?archived=${showArchived}`);
      if (!res.ok) throw new Error("Failed to load workspaces");
      return res.json();
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not create workspace");
        return;
      }
      toast.success("Workspace created");
      setActiveWorkspaceId(d.workspace.id);
      setName("");
      setDescription("");
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleArchive(ws: WorkspaceListItem) {
    const res = await fetch(`/api/workspaces/${ws.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !ws.isArchived }),
    });
    if (res.ok) {
      toast.success(ws.isArchived ? "Workspace restored" : "Workspace archived");
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    } else {
      const d = await res.json();
      toast.error(d.error || "Action failed");
    }
  }

  const workspaces = data?.workspaces ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Workspaces
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Create, manage, switch, and organize your team workspaces.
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
            Create Workspace
          </GlassButton>
        </div>
      </div>

      {isLoading ? (
        <GlassCard className="p-8 text-center text-sm text-slate-500">
          Loading workspaces...
        </GlassCard>
      ) : workspaces.length === 0 ? (
        <GlassCard className="p-10 text-center space-y-3">
          <Briefcase className="w-10 h-10 text-indigo-500 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            No workspaces found
          </h2>
          <GlassButton onClick={() => setModalOpen(true)}>
            Create your first workspace
          </GlassButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {workspaces.map((ws) => {
            const isActive = ws.id === activeWorkspaceId;
            return (
              <GlassCard
                key={ws.id}
                variant={isActive ? "highlight" : "default"}
                hoverable
                className="flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                      {ws.role}
                    </span>
                    {ws.isArchived && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                        Archived
                      </span>
                    )}
                  </div>
                  <Link href={`/workspaces/${ws.id}`}>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-3 hover:text-indigo-500 transition-colors">
                      {ws.name}
                    </h2>
                  </Link>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {ws.description || "No description provided."}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-900/6 dark:border-white/8">
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {ws._count.members} members
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FolderKanban className="w-3.5 h-3.5" /> {ws._count.projects} projects
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GlassButton
                      size="xs"
                      variant={isActive ? "primary" : "secondary"}
                      onClick={() => {
                        setActiveWorkspaceId(ws.id);
                        toast.success(`Switched to ${ws.name}`);
                      }}
                    >
                      {isActive ? "Active" : "Switch"}
                    </GlassButton>
                    <Link href={`/workspaces/${ws.id}`} className="flex-1">
                      <GlassButton size="xs" variant="outline" className="w-full">
                        Settings & Members
                      </GlassButton>
                    </Link>
                    {(ws.role === "OWNER" || ws.role === "ADMIN") && (
                      <button
                        type="button"
                        onClick={() => toggleArchive(ws)}
                        title={ws.isArchived ? "Restore" : "Archive"}
                        className="p-1.5 rounded-lg glass-surface text-slate-500 hover:text-amber-500 cursor-pointer"
                      >
                        {ws.isArchived ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Workspace"
        description="Set up a new collaborative space for your team."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <GlassInput
            label="Workspace Name"
            placeholder="Design & Engineering"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description"
            placeholder="Describe this workspace..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" loading={submitting}>
              Create Workspace
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
