"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FolderKanban, Loader2, Search, Tag, UserCheck, CheckSquare } from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { GlassModal } from "@/components/glass/GlassModal";
import { GlassInput } from "@/components/glass/GlassInput";

interface SearchResults {
  projects: { id: string; name: string; key: string; color: string }[];
  tasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
    project: { id: string; name: string; key: string };
  }[];
  members: { id: string; name: string; email: string }[];
  labels: { id: string; name: string; color: string }[];
}

export function CommandSearchModal() {
  const router = useRouter();
  const {
    commandSearchOpen,
    setCommandSearchOpen,
    activeWorkspaceId,
    setActiveTaskId,
  } = useAppStore();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    projects: [],
    tasks: [],
    members: [],
    labels: [],
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandSearchOpen(!commandSearchOpen);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandSearchOpen, setCommandSearchOpen]);

  useEffect(() => {
    if (!commandSearchOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (activeWorkspaceId) params.set("workspaceId", activeWorkspaceId);
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch {
        // Ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [commandSearchOpen, query, activeWorkspaceId]);

  return (
    <GlassModal
      open={commandSearchOpen}
      onClose={() => setCommandSearchOpen(false)}
      size="lg"
    >
      <div className="space-y-4">
        <GlassInput
          autoFocus
          placeholder="Search tasks, projects, members, labels..."
          leftIcon={
            loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="max-h-[55vh] overflow-y-auto space-y-4 pr-1">
          {results.tasks.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                Tasks
              </p>
              {results.tasks.slice(0, 6).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setCommandSearchOpen(false);
                    setActiveTaskId(t.id);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/8 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CheckSquare className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {t.title}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                    {t.project.key} · {t.status}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.projects.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                Projects
              </p>
              {results.projects.slice(0, 5).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setCommandSearchOpen(false);
                    router.push(`/projects/${p.id}`);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/8 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <FolderKanban
                      className="w-4 h-4 shrink-0"
                      style={{ color: p.color }}
                    />
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {p.name}
                    </span>
                  </span>
                  <span className="text-xs font-mono text-slate-500">{p.key}</span>
                </button>
              ))}
            </div>
          )}

          {results.members.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                Team Members
              </p>
              {results.members.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl text-sm"
                >
                  <span className="flex items-center gap-2.5 text-slate-900 dark:text-white">
                    <UserCheck className="w-4 h-4 text-emerald-500" />
                    {m.name}
                  </span>
                  <span className="text-xs text-slate-500">{m.email}</span>
                </div>
              ))}
            </div>
          )}

          {results.labels.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                Labels
              </p>
              <div className="flex flex-wrap gap-2 px-2">
                {results.labels.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setCommandSearchOpen(false);
                      router.push(`/search?labelId=${l.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-surface text-xs cursor-pointer"
                  >
                    <Tag className="w-3 h-3" style={{ color: l.color }} />
                    {l.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!loading &&
            results.tasks.length === 0 &&
            results.projects.length === 0 &&
            results.members.length === 0 && (
              <p className="text-center text-sm text-slate-500 py-8">
                No matching items found. Try another keyword or open full{" "}
                <button
                  type="button"
                  onClick={() => {
                    setCommandSearchOpen(false);
                    router.push("/search");
                  }}
                  className="text-indigo-500 underline cursor-pointer"
                >
                  Search & Filters
                </button>
                .
              </p>
            )}
        </div>
      </div>
    </GlassModal>
  );
}
