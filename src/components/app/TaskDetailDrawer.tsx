"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import {
  Activity as ActivityIcon,
  Calendar,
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
import { formatBytes } from "@/lib/utils";
import { GlassAvatar } from "@/components/glass/GlassAvatar";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/GlassInput";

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
  assignees: { user: { id: string; name: string; email: string; image: string | null } }[];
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
    members: { user: { id: string; name: string; email: string; image: string | null } }[];
    boards: { columns: { id: string; name: string }[] }[];
  };
}

export function TaskDetailDrawer({ currentUserId }: { currentUserId: string }) {
  const queryClient = useQueryClient();
  const { activeTaskId, setActiveTaskId } = useAppStore();
  const { socket } = useSocket();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const seenEventsRef = useRef<Set<string>>(new Set());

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
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
    }
  }, [task?.id, task?.title, task?.description]);

  useEffect(() => {
    if (!socket || !task?.projectId) return;
    socket.emit("join:project", task.projectId);

    const handleRealtime = (envelope: { eventId?: string; payload?: { taskId?: string; id?: string } }) => {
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
  const selectedAssigneeIds = new Set(task?.assignees.map((a) => a.user.id) ?? []);
  const selectedLabelIds = new Set(task?.labels.map((l) => l.label.id) ?? []);

  return (
    <AnimatePresence>
      {activeTaskId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveTaskId(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-2xl h-full glass-modal flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-mono px-2 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  {task?.project.key ?? "TASK"}
                </span>
                <span className="text-xs text-slate-500 truncate">
                  {task?.project.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {task && (
                  <>
                    <GlassButton
                      variant="ghost"
                      size="xs"
                      onClick={handleDuplicateTask}
                      icon={<Copy className="w-3.5 h-3.5" />}
                    >
                      Duplicate
                    </GlassButton>
                    <GlassButton
                      variant="ghost"
                      size="xs"
                      onClick={handleDeleteTask}
                      className="text-red-500 hover:text-red-400"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Delete
                    </GlassButton>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTaskId(null)}
                  aria-label="Close task panel"
                  className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            {isLoading || !task ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading task details...
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Title & Description */}
                <div className="space-y-3">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={() => {
                      if (title.trim() && title.trim() !== task.title) {
                        patchTask({ title: title.trim() });
                      }
                    }}
                    className="w-full text-xl font-bold bg-transparent border-b border-transparent focus:border-indigo-500/50 focus:outline-none pb-1 text-slate-900 dark:text-white"
                  />
                  <GlassTextarea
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
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white/30 dark:bg-slate-900/35 border border-slate-900/8 dark:border-white/10">
                  <GlassSelect
                    label="Status / Column"
                    value={task.columnId ?? ""}
                    onChange={(e) => patchTask({ columnId: e.target.value })}
                  >
                    {columns.map((c) => (
                      <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                        {c.name}
                      </option>
                    ))}
                  </GlassSelect>

                  <GlassSelect
                    label="Priority"
                    value={task.priority}
                    onChange={(e) => patchTask({ priority: e.target.value })}
                  >
                    <option value="LOW" className="bg-slate-900 text-white">Low</option>
                    <option value="MEDIUM" className="bg-slate-900 text-white">Medium</option>
                    <option value="HIGH" className="bg-slate-900 text-white">High</option>
                    <option value="URGENT" className="bg-slate-900 text-white">Urgent</option>
                  </GlassSelect>

                  <GlassInput
                    label="Start Date"
                    type="date"
                    value={task.startDate ? format(new Date(task.startDate), "yyyy-MM-dd") : ""}
                    onChange={(e) =>
                      patchTask({
                        startDate: e.target.value
                          ? new Date(`${e.target.value}T09:00:00.000Z`).toISOString()
                          : null,
                      })
                    }
                  />

                  <GlassInput
                    label="Due Date"
                    type="date"
                    value={task.dueDate ? format(new Date(task.dueDate), "yyyy-MM-dd") : ""}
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
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Assignees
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
                              ? "bg-indigo-500/20 border-indigo-500/50 text-indigo-700 dark:text-indigo-200"
                              : "glass-surface text-slate-600 dark:text-slate-300 opacity-75 hover:opacity-100"
                          }`}
                        >
                          <GlassAvatar name={m.name} image={m.image} size="xs" />
                          <span>{m.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Labels */}
                {task.project.labels.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" /> Labels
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
                                ? "bg-indigo-500/20 border-indigo-400/50 text-slate-900 dark:text-white font-semibold"
                                : "glass-surface opacity-70 hover:opacity-100"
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
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5" /> Checklist
                  </p>
                  <div className="space-y-1.5">
                    {task.checklists.flatMap((c) => c.items).map((item) => (
                      <label
                        key={item.id}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl glass-surface cursor-pointer text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={item.isCompleted}
                          onChange={(e) =>
                            toggleChecklistItem(item.id, e.target.checked)
                          }
                          className="rounded border-slate-400 accent-indigo-500"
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
                    <GlassInput
                      placeholder="Add checklist item..."
                      value={newCheckItem}
                      onChange={(e) => setNewCheckItem(e.target.value)}
                      containerClassName="flex-1"
                    />
                    <GlassButton
                      type="submit"
                      variant="secondary"
                      icon={<Plus className="w-4 h-4" />}
                    >
                      Add
                    </GlassButton>
                  </form>
                </div>

                {/* Attachments */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5" /> Attachments ({task.attachments.length})
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <GlassButton
                      size="xs"
                      variant="secondary"
                      loading={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      icon={<Upload className="w-3.5 h-3.5" />}
                    >
                      Upload File
                    </GlassButton>
                  </div>

                  {task.attachments.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {task.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="glass-surface rounded-xl p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {att.mimeType.startsWith("image/") ? (
                              <img
                                src={`${att.url}?inline=true`}
                                alt={att.originalName}
                                className="w-10 h-10 rounded-lg object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-indigo-500/15 flex items-center justify-center text-indigo-500 shrink-0">
                                <Paperclip className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                                {att.originalName}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {formatBytes(att.size)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <a
                              href={att.url}
                              className="p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-500 hover:text-indigo-500"
                              title="Download"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDeleteAttachment(att.id)}
                              className="p-1.5 rounded-lg hover:bg-red-500/10 text-slate-500 hover:text-red-500 cursor-pointer"
                              title="Delete attachment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Comments */}
                <div className="space-y-3 pt-2 border-t border-slate-900/8 dark:border-white/10">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Comments ({task.comments.length})
                  </p>

                  <div className="space-y-2.5">
                    {task.comments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-2xl glass-surface p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <GlassAvatar
                              name={c.author.name}
                              image={c.author.image}
                              size="xs"
                            />
                            <span className="text-xs font-semibold text-slate-900 dark:text-white">
                              {c.author.name}
                            </span>
                            <span className="text-[10px] text-slate-500">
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
                                className="p-1 text-slate-400 hover:text-indigo-500 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(c.id)}
                                className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {editingCommentId === c.id ? (
                          <div className="space-y-2 pt-1">
                            <GlassTextarea
                              value={editingCommentText}
                              onChange={(e) => setEditingCommentText(e.target.value)}
                            />
                            <div className="flex gap-2">
                              <GlassButton
                                size="xs"
                                onClick={() => handleSaveCommentEdit(c.id)}
                              >
                                Save
                              </GlassButton>
                              <GlassButton
                                size="xs"
                                variant="ghost"
                                onClick={() => setEditingCommentId(null)}
                              >
                                Cancel
                              </GlassButton>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                            {c.content}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddComment} className="space-y-2">
                    <GlassTextarea
                      placeholder="Write a comment... Tip: use @Name to mention a teammate"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                    />
                    <div className="flex justify-end">
                      <GlassButton
                        type="submit"
                        size="sm"
                        icon={<Send className="w-3.5 h-3.5" />}
                      >
                        Post Comment
                      </GlassButton>
                    </div>
                  </form>
                </div>

                {/* Activity History */}
                <div className="space-y-2 pt-2 border-t border-slate-900/8 dark:border-white/10">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <ActivityIcon className="w-3.5 h-3.5" /> Activity History
                  </p>
                  <div className="space-y-2">
                    {task.activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
                      >
                        <span>
                          <strong className="text-slate-800 dark:text-slate-200">
                            {act.actor.name}
                          </strong>{" "}
                          {act.action.toLowerCase().replace(/_/g, " ")}
                        </span>
                        <span className="text-[10px]">
                          {formatDistanceToNow(new Date(act.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
