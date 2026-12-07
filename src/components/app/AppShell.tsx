"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import type { SessionUser } from "@/lib/auth";
import { useAppStore } from "@/stores/app-store";
import { useSocket } from "@/components/providers/AppProviders";
import { GlassAvatar } from "@/components/glass/GlassAvatar";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassDropdown } from "@/components/glass/GlassDropdown";
import { GlassNotification, type NotificationItemData } from "@/components/glass/GlassNotification";
import { GlassSidebar } from "@/components/glass/GlassSidebar";
import { ThemeToggle } from "@/components/glass/ThemeToggle";
import { CommandSearchModal } from "./CommandSearchModal";
import { TaskDetailDrawer } from "./TaskDetailDrawer";

interface WorkspaceSummary {
  id: string;
  name: string;
  role: string;
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { socket, connected } = useSocket();
  const seenNotifIds = useRef<Set<string>>(new Set());
  const {
    activeWorkspaceId,
    setActiveWorkspaceId,
    setMobileNavOpen,
    setCommandSearchOpen,
    setActiveTaskId,
  } = useAppStore();

  const { data: wsData } = useQuery<{ workspaces: WorkspaceSummary[] }>({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const res = await fetch("/api/workspaces");
      if (!res.ok) throw new Error("Failed to load workspaces");
      return res.json();
    },
  });

  const workspaces = wsData?.workspaces ?? [];

  useEffect(() => {
    if (workspaces.length > 0) {
      const valid = workspaces.some((w) => w.id === activeWorkspaceId);
      if (!valid) {
        setActiveWorkspaceId(workspaces[0].id);
      }
    } else if (activeWorkspaceId) {
      setActiveWorkspaceId(null);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspaceId]);

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  const { data: notifData } = useQuery<{
    notifications: NotificationItemData[];
    unreadCount: number;
  }>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await fetch("/api/notifications?limit=15");
      if (!res.ok) throw new Error("Failed to load notifications");
      return res.json();
    },
  });

  const notifications = notifData?.notifications ?? [];
  const unreadCount = notifData?.unreadCount ?? 0;

  useEffect(() => {
    if (!socket) return;
    if (activeWorkspace?.id) {
      socket.emit("join:workspace", activeWorkspace.id);
    }

    const onNotification = (envelope: {
      eventId?: string;
      payload?: NotificationItemData;
    }) => {
      if (envelope?.eventId) {
        if (seenNotifIds.current.has(envelope.eventId)) return;
        seenNotifIds.current.add(envelope.eventId);
      }
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      if (envelope?.payload?.title) {
        toast.info(envelope.payload.title, {
          description: envelope.payload.message,
        });
      }
    };

    const onWorkspaceUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    };

    socket.on("notification:created", onNotification);
    socket.on("member:joined", onWorkspaceUpdate);
    socket.on("task:created", onWorkspaceUpdate);

    return () => {
      socket.off("notification:created", onNotification);
      socket.off("member:joined", onWorkspaceUpdate);
      socket.off("task:created", onWorkspaceUpdate);
    };
  }, [socket, activeWorkspace?.id, queryClient]);

  async function markNotificationRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  async function markAllRead() {
    await fetch("/api/notifications/read-all", { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.clear();
    window.location.assign("/signin");
  }

  return (
    <div className="min-h-screen flex w-full">
      <GlassSidebar unreadCount={unreadCount} />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 px-3 sm:px-6 pt-3 pb-2">
          <div className="glass-panel rounded-2xl h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2 rounded-xl glass-surface text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              {/* Workspace Switcher */}
              <GlassDropdown
                align="left"
                trigger={
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-surface text-xs sm:text-sm font-medium text-slate-900 dark:text-white max-w-[190px] sm:max-w-[240px]">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                    <span className="truncate">
                      {activeWorkspace?.name || "Select Workspace"}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                }
              >
                {(close) => (
                  <div className="space-y-1">
                    <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Workspaces
                    </p>
                    {workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          setActiveWorkspaceId(ws.id);
                          close();
                          queryClient.invalidateQueries({ queryKey: ["dashboard"] });
                          queryClient.invalidateQueries({ queryKey: ["projects"] });
                          queryClient.invalidateQueries({ queryKey: ["analytics"] });
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                          ws.id === activeWorkspace?.id
                            ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                            : "hover:bg-slate-900/5 dark:hover:bg-white/8 text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        <span className="truncate">{ws.name}</span>
                        <span className="text-[10px] text-slate-400 ml-2">
                          {ws.role}
                        </span>
                      </button>
                    ))}
                    <div className="pt-1 mt-1 border-t border-slate-900/8 dark:border-white/10">
                      <Link
                        href="/workspaces"
                        onClick={close}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/10"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Manage or Create Workspace
                      </Link>
                    </div>
                  </div>
                )}
              </GlassDropdown>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommandSearchOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-xl glass-surface text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search...</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-900/8 dark:bg-white/10 text-[10px] font-mono">
                  ⌘K
                </kbd>
              </button>

              <span
                title={connected ? "Real-time sync connected" : "Real-time sync reconnecting"}
                className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium glass-surface text-slate-600 dark:text-slate-300"
              >
                {connected ? (
                  <Wifi className="w-3 h-3 text-emerald-500" />
                ) : (
                  <WifiOff className="w-3 h-3 text-amber-500" />
                )}
                <span className="hidden xl:inline">
                  {connected ? "Live" : "Offline"}
                </span>
              </span>

              <ThemeToggle compact />

              {/* Notifications Dropdown */}
              <GlassDropdown
                menuClassName="w-80 sm:w-96 p-2"
                trigger={
                  <button
                    type="button"
                    aria-label="Notifications"
                    className="relative w-9 h-9 rounded-xl glass-surface flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-indigo-500 cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                }
              >
                {(close) => (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-2 py-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto space-y-1.5">
                      {notifications.length === 0 ? (
                        <p className="text-center text-xs text-slate-500 py-6">
                          You&apos;re all caught up!
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <GlassNotification
                            key={n.id}
                            notification={n}
                            onMarkRead={markNotificationRead}
                            onClick={() => {
                              if (!n.isRead) markNotificationRead(n.id);
                              close();
                              if (n.link) {
                                const url = new URL(n.link, "http://localhost");
                                const taskParam = url.searchParams.get("task");
                                if (taskParam) {
                                  setActiveTaskId(taskParam);
                                }
                                router.push(n.link);
                              }
                            }}
                          />
                        ))
                      )}
                    </div>
                    <div className="pt-1 border-t border-slate-900/8 dark:border-white/10">
                      <Link
                        href="/notifications"
                        onClick={close}
                        className="block text-center text-xs font-medium text-indigo-600 dark:text-indigo-300 py-1.5 hover:underline"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </div>
                )}
              </GlassDropdown>

              {/* Profile Dropdown */}
              <GlassDropdown
                trigger={
                  <div className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl glass-surface">
                    <GlassAvatar name={user.name} image={user.image} size="sm" />
                    <span className="hidden sm:inline text-xs font-medium text-slate-900 dark:text-white max-w-[110px] truncate">
                      {user.name}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                }
              >
                {(close) => (
                  <div className="space-y-1">
                    <div className="px-2.5 py-2 border-b border-slate-900/8 dark:border-white/10">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href="/settings"
                      onClick={close}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/8"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Settings & Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </GlassDropdown>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 sm:px-6 pb-8 pt-2 min-w-0">
          {children}
        </main>
      </div>

      <CommandSearchModal />
      <TaskDetailDrawer currentUserId={user.id} />
    </div>
  );
}
