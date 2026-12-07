"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { FolderKanban, Search, Tag, Users } from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { GlassAvatar } from "@/components/glass/GlassAvatar";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassSelect } from "@/components/glass/GlassInput";

interface SearchResponse {
  projects: { id: string; name: string; key: string; color: string; status: string }[];
  tasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string | null;
    project: { id: string; name: string; key: string; color: string };
  }[];
  members: { id: string; name: string; email: string; image: string | null; role: string }[];
  labels: { id: string; name: string; color: string }[];
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const { activeWorkspaceId, setActiveTaskId } = useAppStore();

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [due, setDue] = useState("");
  const [labelId, setLabelId] = useState(searchParams.get("labelId") || "");
  const [sort, setSort] = useState("updated");

  const { data, isLoading } = useQuery<SearchResponse>({
    queryKey: ["search", activeWorkspaceId, q, status, priority, due, labelId, sort],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (activeWorkspaceId) params.set("workspaceId", activeWorkspaceId);
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (priority) params.set("priority", priority);
      if (due) params.set("due", due);
      if (labelId) params.set("labelId", labelId);
      if (sort) params.set("sort", sort);
      const res = await fetch(`/api/search?${params.toString()}`);
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Global Search & Filters
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Search across authorized projects, tasks, members, and labels.
        </p>
      </div>

      <GlassCard className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <GlassInput
            placeholder="Keyword..."
            leftIcon={<Search className="w-4 h-4" />}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            containerClassName="lg:col-span-2"
          />
          <GlassSelect value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="" className="bg-slate-900 text-white">All Priorities</option>
            <option value="URGENT" className="bg-slate-900 text-white">Urgent</option>
            <option value="HIGH" className="bg-slate-900 text-white">High</option>
            <option value="MEDIUM" className="bg-slate-900 text-white">Medium</option>
            <option value="LOW" className="bg-slate-900 text-white">Low</option>
          </GlassSelect>
          <GlassSelect value={due} onChange={(e) => setDue(e.target.value)}>
            <option value="" className="bg-slate-900 text-white">Any Due Date</option>
            <option value="overdue" className="bg-slate-900 text-white">Overdue</option>
            <option value="upcoming" className="bg-slate-900 text-white">Upcoming</option>
          </GlassSelect>
          <GlassSelect value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="updated" className="bg-slate-900 text-white">Recently Updated</option>
            <option value="dueDate" className="bg-slate-900 text-white">Due Date</option>
            <option value="priority" className="bg-slate-900 text-white">Priority</option>
            <option value="alpha" className="bg-slate-900 text-white">Alphabetical</option>
          </GlassSelect>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <GlassSelect
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-8 text-xs"
          >
            <option value="" className="bg-slate-900 text-white">All Statuses</option>
            <option value="Backlog" className="bg-slate-900 text-white">Backlog</option>
            <option value="To Do" className="bg-slate-900 text-white">To Do</option>
            <option value="In Progress" className="bg-slate-900 text-white">In Progress</option>
            <option value="In Review" className="bg-slate-900 text-white">In Review</option>
            <option value="Done" className="bg-slate-900 text-white">Done</option>
          </GlassSelect>

          {(data?.labels ?? []).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLabelId(labelId === l.id ? "" : l.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border cursor-pointer ${
                labelId === l.id
                  ? "bg-indigo-500 text-white border-indigo-400"
                  : "glass-surface"
              }`}
            >
              <Tag className="w-3 h-3" style={{ color: labelId === l.id ? "#fff" : l.color }} />
              {l.name}
            </button>
          ))}
        </div>
      </GlassCard>

      {isLoading ? (
        <GlassCard className="p-8 text-center text-sm text-slate-500">
          Searching...
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Matching Tasks ({data?.tasks.length ?? 0})
            </h2>
            <GlassCard padding="none" className="divide-y divide-slate-900/6 dark:divide-white/8">
              {(data?.tasks ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  No tasks match your filters.
                </p>
              ) : (
                data?.tasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTaskId(t.id)}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {t.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.project.key} · {t.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full glass-surface">
                        {t.priority}
                      </span>
                      {t.dueDate && (
                        <span className="text-xs text-slate-500">
                          {format(new Date(t.dueDate), "MMM d")}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </GlassCard>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FolderKanban className="w-4 h-4 text-indigo-500" />
                Projects ({data?.projects.length ?? 0})
              </h2>
              <div className="space-y-2">
                {(data?.projects ?? []).map((p) => (
                  <Link key={p.id} href={`/projects/${p.id}`}>
                    <GlassCard padding="sm" hoverable className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {p.name}
                      </span>
                      <span className="text-xs font-mono text-indigo-500">
                        {p.key}
                      </span>
                    </GlassCard>
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-500" />
                Members ({data?.members.length ?? 0})
              </h2>
              <div className="space-y-2">
                {(data?.members ?? []).map((m) => (
                  <GlassCard key={m.id} padding="sm" className="flex items-center gap-2.5">
                    <GlassAvatar name={m.name} image={m.image} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {m.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {m.email}
                      </p>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
