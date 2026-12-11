"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import {
  Activity as ActivityIcon,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { useSocket } from "@/components/providers/AppProviders";
import { easeLiquid } from "@/lib/motion";
import { formatBytes } from "@/lib/utils";
import {
  LiquidGlassAvatar,
  LiquidGlassButton,
  LiquidGlassInput,
  LiquidGlassSelect,
  LiquidGlassTextarea,
} from "@/components/liquid";

interface TaskDetailPayload {
  id: string;
  projectId: string;
  columnId: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  creator: { id: string; name: string; email: string; image: string | null };
  assignees: {
    user: { id: string; name: string; email: string; image: string | null };
  }[];
  labels: { label: { id: string; name: string; color: string } }[];
  checklists: {
    id: string;
    title: string;
    items: { id: string; title: string; isCompleted: boolean }[];
  }[];
  comments: {
    id: string;
    content: string;
    isEdited: boolean;
    createdAt: string;
    author: { id: string; name: string; email: string; image: string | null };
  }[];
  attachments: {
    id: string;
    originalName: string;
    mimeType: string;
    size: number;
    url: string;
    createdAt: string;
    uploader: { id: string; name: string };
  }[];
  activities: {
    id: string;
    action: string;
    createdAt: string;
    actor: { id: string; name: string; image: string | null };
  }[];
  project: {
    id: string;
    name: string;
    key: string;
    labels: { id: string; name: string; color: string }[];
    members: {
      user: { id: string; name: string; email: string; image: string | null };
    }[];
    boards: { columns: { id: string; name: string }[] }[];
  };
}

type DrawerTab = "overview" | "comments" | "attachments" | "activity";

export function TaskDetailDrawer({ currentUserId }: { currentUserId: string }) {
  const queryClient = useQueryClient();
  const { activeTaskId, setActiveTaskId } = useAppStore();
  const { socket } = useSocket();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const seenEventsRef = useRef<Set<string>>(new Set());

  const [tab, setTab] = useState<DrawerTab>("overview");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newCheckItem, setNewCheckItem] = useState("");
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery<{ task: TaskDetailPayload }>({
    queryKey: ["task", activeTaskId],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${activeTaskId}`);
      if (!res.ok) throw new Error("Failed to load task");
      return res.json();
    },
    enabled: Boolean(activeTaskId),
  });

  const task = data?.task;

  useEffect(() => {
    if (task?.id) {
      // Reset the edit draft when the selected task's server snapshot changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTitle(task.title);
      setDescription(task.description ?? "");
    }
  }, [task?.id, task?.title, task?.description]);

  useEffect(() => {
    // Each task starts on its overview tab, even when opened from a different drawer tab.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTab("overview");
  }, [activeTaskId]);

  useEffect(() => {
    if (!socket || !task?.projectId) return;
    socket.emit("join:project", task.projectId);

    const handleRealtime = (envelope: {
      eventId?: string;
      payload?: { taskId?: string; id?: string };
    }) => {
      if (envelope?.eventId) {
        if (seenEventsRef.current.has(envelope.eventId)) return;
        seenEventsRef.current.add(envelope.eventId);
      }
      const targetId = envelope?.payload?.taskId || envelope?.payload?.id;
      if (!targetId || targetId === activeTaskId) {
        queryClient.invalidateQueries({ queryKey: ["task", activeTaskId] });
      }
    };

    socket.on("task:updated", handleRealtime);
    socket.on("task:moved", handleRealtime);
    socket.on("comment:created", handleRealtime);
    socket.on("comment:updated", handleRealtime);
    socket.on("comment:deleted", handleRealtime);

    return () => {
      socket.off("task:updated", handleRealtime);
      socket.off("task:moved", handleRealtime);
      socket.off("comment:created", handleRealtime);
      socket.off("comment:updated", handleRealtime);
      socket.off("comment:deleted", handleRealtime);
    };
  }, [socket, task?.projectId, activeTaskId, queryClient]);

  useEffect(() => {
    if (!activeTaskId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveTaskId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTaskId, setActiveTaskId]);

  async function patchTask(payload: Record<string, unknown>) {
    if (!task) return;
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.error || "Update failed");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["task", task.id] });
    queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  async function handleAddChecklistItem(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !newCheckItem.trim()) return;
    const res = await fetch(`/api/tasks/${task.id}/checklists`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newCheckItem }),
    });
    if (res.ok) {
      setNewCheckItem("");
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
      queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
    }
  }

  async function toggleChecklistItem(itemId: string, isCompleted: boolean) {
    if (!task) return;
    const res = await fetch(`/api/checklists/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isCompleted }),
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
      queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !task) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/tasks/${task.id}/attachments`, {
        method: "POST",
        body: fd,
      });
      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || "Upload failed");
        return;
      }
      toast.success("Attachment uploaded");
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
      queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
    } catch {
      toast.error("Failed to upload file");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    if (!task) return;
    const res = await fetch(`/api/attachments/${attachmentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Attachment removed");
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !commentText.trim()) return;
    const res = await fetch(`/api/tasks/${task.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: commentText }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Comment failed");
      return;
    }
    setCommentText("");
    setTab("comments");
    queryClient.invalidateQueries({ queryKey: ["task", task.id] });
    queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
  }

  async function handleSaveCommentEdit(commentId: string) {
    if (!task || !editingCommentText.trim()) return;
    const res = await fetch(`/api/comments/${commentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editingCommentText }),
    });
    if (res.ok) {
      setEditingCommentId(null);
      setEditingCommentText("");
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!task) return;
    const res = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
    }
  }

  async function handleDuplicateTask() {
    if (!task) return;
    const res = await fetch(`/api/tasks/${task.id}/duplicate`, { method: "POST" });
    if (res.ok) {
      const d = await res.json();
      toast.success("Task duplicated");
      queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
      setActiveTaskId(d.task.id);
    }
  }

  async function handleDeleteTask() {
    if (!task) return;
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Task deleted");
      queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setActiveTaskId(null);
    }
  }

  const columns = task?.project.boards[0]?.columns ?? [];
  const projectMembers = task?.project.members.map((m) => m.user) ?? [];
  const selectedAssigneeIds = new Set(
    task?.assignees.map((a) => a.user.id) ?? []
  );
  const selectedLabelIds = new Set(task?.labels.map((l) => l.label.id) ?? []);

  const checklistItems = task?.checklists.flatMap((c) => c.items) ?? [];
  const checklistDone = checklistItems.filter((i) => i.isCompleted).length;

  const tabs: { id: DrawerTab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "comments", label: "Comments", count: task?.comments.length ?? 0 },
    { id: "attachments", label: "Files", count: task?.attachments.length ?? 0 },
    { id: "activity", label: "Activity", count: task?.activities.length ?? 0 },
  ];

  return (
    <AnimatePresence>
      {activeTaskId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveTaskId(null)}
            className="fixed inset-0 bg-black/65 backdrop-blur-md"
          />

          <motion.aside
            initial={{ x: "100%", opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.6 }}
            transition={{ duration: 0.34, ease: easeLiquid }}
            className="relative z-10 w-full max-w-2xl h-full liquid-overlay liquid-rim flex flex-col overflow-hidden sm:rounded-l-[28px]"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-lg bg-violet-500/20 text-violet-600 dark:text-violet-200 border border-violet-400/30">
                  {task?.project.key ?? "TASK"}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-300 truncate">
                  {task?.project.name}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {task && (
                  <>
                    <LiquidGlassButton
                      variant="ghost"
                      size="xs"
                      onClick={handleDuplicateTask}
                      icon={<Copy className="w-3.5 h-3.5" />}
                    >
                      Duplicate
                    </LiquidGlassButton>
                    <LiquidGlassButton
                      variant="ghost"
                      size="xs"
                      onClick={handleDeleteTask}
                      className="text-rose-500 hover:text-rose-400"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Delete
                    </LiquidGlassButton>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTaskId(null)}
                  aria-label="Close task panel"
                  className="p-2 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isLoading || !task ? (
              <div className="p-10 text-center text-sm text-slate-400">
                Loading task details...
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Title + Tab Switcher */}
                <div className="px-5 pt-4 pb-3 border-b border-white/[0.08] space-y-3">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={() => {
                      if (title.trim() && title.trim() !== task.title) {
                        patchTask({ title: title.trim() });
                      }
                    }}
                    className="w-full text-xl sm:text-2xl font-semibold tracking-tight bg-transparent border-b border-transparent focus:border-violet-400/60 focus:outline-none pb-1 text-slate-900 dark:text-white"
                  />

                  <div className="inline-flex items-center gap-1 p-1 rounded-xl liquid-recessed overflow-x-auto max-w-full">
                    {tabs.map((item) => {
                      const active = tab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTab(item.id)}
                          className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? "text-white"
                              : "text-slate-500 dark:text-slate-300 hover:text-white"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="task-tab-pill"
                              transition={{ type: "spring", stiffness: 380, damping: 32 }}
                              className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-500 to-indigo-500 -z-10"
                            />
                          )}
                          {item.label}
                          {item.count !== undefined && (
                            <span className="ml-1.5 text-[10px] opacity-80 font-mono">
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tab Body */}
                <div className="flex-1 overflow-y-auto p-5 space-y-6">
                  {tab === "overview" && (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <LiquidGlassTextarea
                        label="Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        onBlur={() => {
                          if (description !== (task.description ?? "")) {
                            patchTask({ description: description || null });
                          }
                        }}
                        placeholder="Add task details, acceptance criteria, or notes..."
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl liquid-recessed">
                        <LiquidGlassSelect
                          label="Status / Column"
                          value={task.columnId ?? ""}
                          onChange={(e) => patchTask({ columnId: e.target.value })}
                        >
                          {columns.map((c) => (
                            <option
                              key={c.id}
                              value={c.id}
                              className="bg-slate-900 text-white"
                            >
                              {c.name}
                            </option>
                          ))}
                        </LiquidGlassSelect>

                        <LiquidGlassSelect
                          label="Priority"
                          value={task.priority}
                          onChange={(e) => patchTask({ priority: e.target.value })}
                        >
                          <option value="LOW" className="bg-slate-900 text-white">Low</option>
                          <option value="MEDIUM" className="bg-slate-900 text-white">Medium</option>
                          <option value="HIGH" className="bg-slate-900 text-white">High</option>
                          <option value="URGENT" className="bg-slate-900 text-white">Urgent</option>
                        </LiquidGlassSelect>

                        <LiquidGlassInput
                          label="Start Date"
                          type="date"
                          value={
                            task.startDate
                              ? format(new Date(task.startDate), "yyyy-MM-dd")
                              : ""
                          }
                          onChange={(e) =>
                            patchTask({
                              startDate: e.target.value
                                ? new Date(`${e.target.value}T09:00:00.000Z`).toISOString()
                                : null,
                            })
                          }
                        />

                        <LiquidGlassInput
                          label="Due Date"
                          type="date"
                          value={
                            task.dueDate
                              ? format(new Date(task.dueDate), "yyyy-MM-dd")
                              : ""
                          }
                          onChange={(e) =>
                            patchTask({
                              dueDate: e.target.value
                                ? new Date(`${e.target.value}T17:00:00.000Z`).toISOString()
                                : null,
                            })
                          }
                        />
                      </div>

                      {/* Assignees */}
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-violet-400" />
                          Assignees
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {projectMembers.map((m) => {
                            const assigned = selectedAssigneeIds.has(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  const next = new Set(selectedAssigneeIds);
                                  if (assigned) next.delete(m.id);
                                  else next.add(m.id);
                                  patchTask({ assigneeIds: Array.from(next) });
                                }}
                                className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                                  assigned
                                    ? "bg-violet-500/20 border-violet-400/50 text-violet-700 dark:text-violet-100"
                                    : "liquid-surface opacity-75 hover:opacity-100"
                                }`}
                              >
                                <LiquidGlassAvatar
                                  name={m.name}
                                  image={m.image}
                                  size="xs"
                                />
                                <span>{m.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Labels */}
                      {task.project.labels.length > 0 && (
                        <div className="space-y-2.5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300 flex items-center gap-1.5">
                            <Tag className="w-3.5 h-3.5 text-violet-400" /> Labels
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {task.project.labels.map((lbl) => {
                              const active = selectedLabelIds.has(lbl.id);
                              return (
                                <button
                                  key={lbl.id}
                                  type="button"
                                  onClick={() => {
                                    const next = new Set(selectedLabelIds);
                                    if (active) next.delete(lbl.id);
                                    else next.add(lbl.id);
                                    patchTask({ labelIds: Array.from(next) });
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-all cursor-pointer ${
                                    active
                                      ? "bg-violet-500/20 border-violet-400/50 text-slate-900 dark:text-white font-semibold"
                                      : "liquid-surface opacity-70 hover:opacity-100"
                                  }`}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: lbl.color }}
                                  />
                                  {lbl.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Checklist */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300 flex items-center gap-1.5">
                            <CheckSquare className="w-3.5 h-3.5 text-violet-400" />{" "}
                            Checklist
                          </p>
                          {checklistItems.length > 0 && (
                            <span className="text-xs font-mono text-slate-400">
                              {checklistDone}/{checklistItems.length}
                            </span>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {checklistItems.map((item) => (
                            <label
                              key={item.id}
                              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl liquid-surface cursor-pointer text-sm"
                            >
                              <input
                                type="checkbox"
                                checked={item.isCompleted}
                                onChange={(e) =>
                                  toggleChecklistItem(item.id, e.target.checked)
                                }
                                className="rounded accent-violet-500"
                              />
                              <span
                                className={
                                  item.isCompleted
                                    ? "line-through text-slate-400"
                                    : "text-slate-800 dark:text-slate-100"
                                }
                              >
                                {item.title}
                              </span>
                            </label>
                          ))}
                        </div>
                        <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                          <LiquidGlassInput
                            placeholder="Add checklist item..."
                            value={newCheckItem}
                            onChange={(e) => setNewCheckItem(e.target.value)}
                            containerClassName="flex-1"
                          />
                          <LiquidGlassButton
                            type="submit"
                            variant="secondary"
                            icon={<Plus className="w-4 h-4" />}
                          >
                            Add
                          </LiquidGlassButton>
                        </form>
                      </div>

                      {/* Inline Recent Comments + Quick Comment Shortcut */}
                      <div className="pt-2 border-t border-white/10 space-y-3">
                        {task.comments.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300 flex items-center gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-violet-400" />
                              Latest Discussion
                            </p>
                            {task.comments.slice(-2).map((c) => (
                              <div
                                key={c.id}
                                className="rounded-xl liquid-surface p-2.5 text-xs space-y-1"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {c.author.name}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {formatDistanceToNow(new Date(c.createdAt), {
                                      addSuffix: true,
                                    })}
                                  </span>
                                </div>
                                <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                                  {c.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                        <form onSubmit={handleAddComment} className="space-y-2.5">
                          <LiquidGlassTextarea
                            label="Quick Comment"
                            placeholder="Write a comment... Tip: use @Name to mention a teammate"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                          />
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setTab("comments")}
                              className="text-xs text-violet-400 hover:underline cursor-pointer"
                            >
                              View all {task.comments.length} comments →
                            </button>
                            <LiquidGlassButton
                              type="submit"
                              size="sm"
                              icon={<Send className="w-3.5 h-3.5" />}
                            >
                              Post Comment
                            </LiquidGlassButton>
                          </div>
                        </form>
                      </div>
                    </motion.div>
                  )}

                  {tab === "comments" && (
                    <motion.div
                      key="comments"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <div className="space-y-2.5">
                        {task.comments.length === 0 ? (
                          <p className="text-center text-sm text-slate-400 py-8">
                            No comments yet. Start the discussion below.
                          </p>
                        ) : (
                          task.comments.map((c) => (
                            <div
                              key={c.id}
                              className="rounded-2xl liquid-surface p-3.5 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <LiquidGlassAvatar
                                    name={c.author.name}
                                    image={c.author.image}
                                    size="xs"
                                  />
                                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                    {c.author.name}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {formatDistanceToNow(new Date(c.createdAt), {
                                      addSuffix: true,
                                    })}
                                    {c.isEdited && " · edited"}
                                  </span>
                                </div>
                                {c.author.id === currentUserId && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCommentId(c.id);
                                        setEditingCommentText(c.content);
                                      }}
                                      className="p-1 text-slate-400 hover:text-violet-400 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(c.id)}
                                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {editingCommentId === c.id ? (
                                <div className="space-y-2">
                                  <LiquidGlassTextarea
                                    value={editingCommentText}
                                    onChange={(e) =>
                                      setEditingCommentText(e.target.value)
                                    }
                                  />
                                  <div className="flex gap-2">
                                    <LiquidGlassButton
                                      size="xs"
                                      onClick={() => handleSaveCommentEdit(c.id)}
                                    >
                                      Save
                                    </LiquidGlassButton>
                                    <LiquidGlassButton
                                      size="xs"
                                      variant="ghost"
                                      onClick={() => setEditingCommentId(null)}
                                    >
                                      Cancel
                                    </LiquidGlassButton>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                                  {c.content}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </div>

                      <form onSubmit={handleAddComment} className="space-y-2.5 pt-2">
                        <LiquidGlassTextarea
                          placeholder="Write a comment... Tip: use @Name to mention a teammate"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                        />
                        <div className="flex justify-end">
                          <LiquidGlassButton
                            type="submit"
                            size="sm"
                            icon={<Send className="w-3.5 h-3.5" />}
                          >
                            Post Comment
                          </LiquidGlassButton>
                        </div>
                      </form>
                    </motion.div>
                  )}

                  {tab === "attachments" && (
                    <motion.div
                      key="attachments"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5 text-violet-400" />
                          Verified Attachments ({task.attachments.length})
                        </p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                        <LiquidGlassButton
                          size="xs"
                          variant="secondary"
                          loading={uploading}
                          onClick={() => fileInputRef.current?.click()}
                          icon={<Upload className="w-3.5 h-3.5" />}
                        >
                          Upload File
                        </LiquidGlassButton>
                      </div>

                      {task.attachments.length === 0 ? (
                        <div className="p-10 text-center rounded-2xl liquid-recessed text-sm text-slate-400">
                          No files attached yet. Supports images, PDFs, and documents up to 10 MB.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {task.attachments.map((att) => (
                            <div
                              key={att.id}
                              className="liquid-surface rounded-2xl p-3 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {att.mimeType.startsWith("image/") ? (
                                  <Image
                                    src={`${att.url}?inline=true`}
                                    alt={att.originalName}
                                    width={44}
                                    height={44}
                                    unoptimized
                                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                                  />
                                ) : (
                                  <div className="w-11 h-11 rounded-xl bg-violet-500/15 flex items-center justify-center text-violet-400 shrink-0">
                                    <Paperclip className="w-4 h-4" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                                    {att.originalName}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {formatBytes(att.size)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <a
                                  href={att.url}
                                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-violet-400"
                                  title="Download"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAttachment(att.id)}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {tab === "activity" && (
                    <motion.div
                      key="activity"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <ActivityIcon className="w-3.5 h-3.5 text-violet-400" />
                        Audit History
                      </p>
                      <div className="space-y-2.5">
                        {task.activities.map((act) => (
                          <div
                            key={act.id}
                            className="flex items-center justify-between p-3 rounded-xl liquid-recessed text-xs"
                          >
                            <span className="text-slate-700 dark:text-slate-200">
                              <strong>{act.actor.name}</strong>{" "}
                              {act.action.toLowerCase().replace(/_/g, " ")}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatDistanceToNow(new Date(act.createdAt), {
                                addSuffix: true,
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
