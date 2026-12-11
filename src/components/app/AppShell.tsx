"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import type { SessionUser } from "@/lib/auth";
import { useAppStore } from "@/stores/app-store";
import { useSocket } from "@/components/providers/AppProviders";
import {
  LiquidGlassAvatar,
  LiquidGlassDropdown,
  LiquidGlassNotification,
  LiquidGlassSidebar,
  type NotificationItemData,
} from "@/components/liquid";
import { ThemeToggle } from "@/components/glass/ThemeToggle";
import { CommandSearchModal } from "./CommandSearchModal";
import { TaskDetailDrawer } from "./TaskDetailDrawer";

interface WorkspaceSummary {
  id: string;
  name: string;
  role: string;
}

const EMPTY_WORKSPACES: WorkspaceSummary[] = [];

const routeTitles: Record<string, string> = {
  "/dashboard": "Overview",
  "/projects": "Projects",
  "/workspaces": "Workspaces",
  "/notifications": "Inbox",
  "/calendar": "Calendar",
  "/analytics": "Analytics",
  "/search": "Search",
  "/settings": "Settings",
};

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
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

  const workspaces = wsData?.workspaces ?? EMPTY_WORKSPACES;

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
    router.replace("/signin");
  }

  const pageLabel =
    Object.entries(routeTitles).find(([key]) =>
      pathname === key || pathname.startsWith(`${key}/`)
    )?.[1] ?? "Workspace";

  const renderWorkspaceSelector = (collapsed: boolean) => (
    <LiquidGlassDropdown
      align="left"
      className="w-full"
      menuClassName="w-60"
      trigger={
        <div
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl liquid-recessed hover:border-violet-400/40 transition-colors ${
            collapsed ? "justify-center px-1.5" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm">
              {activeWorkspace?.name?.charAt(0)?.toUpperCase() ?? "P"}
            </span>
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {activeWorkspace?.name || "Select Workspace"}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {activeWorkspace?.role ?? "Workspace"}
                </p>
              </div>
            )}
          </div>
          {!collapsed && <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
        </div>
      }
    >
      {(close) => (
        <div className="space-y-1">
          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Switch Workspace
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
                queryClient.invalidateQueries({ queryKey: ["calendar"] });
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                ws.id === activeWorkspace?.id
                  ? "bg-violet-500/20 text-violet-600 dark:text-violet-200"
                  : "hover:bg-white/10 text-slate-700 dark:text-slate-200"
              }`}
            >
              <span className="truncate">{ws.name}</span>
              <span className="text-[10px] opacity-70 ml-2">{ws.role}</span>
            </button>
          ))}
          {(activeWorkspace?.role === "OWNER" || activeWorkspace?.role === "ADMIN") && (
            <div className="pt-1 mt-1 border-t border-slate-200 dark:border-white/10">
              <Link
                href="/workspaces"
                onClick={close}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/10"
              >
                <Plus className="w-3.5 h-3.5" />
                Manage Workspaces
              </Link>
            </div>
          )}
        </div>
      )}
    </LiquidGlassDropdown>
  );

  return (
    <div className="min-h-screen flex w-full">
      <LiquidGlassSidebar
        unreadCount={unreadCount}
        workspaceSelector={renderWorkspaceSelector}
        workspaceRole={activeWorkspace?.role}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating Glass Top Navigation */}
        <header className="sticky top-0 z-30 px-3 sm:px-6 pt-3 pb-2">
          <div className="liquid-chrome liquid-rim rounded-2xl h-14 px-3 sm:px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2 rounded-xl liquid-surface text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="hidden sm:flex items-center gap-2 text-xs">
                <span className="text-slate-400 dark:text-slate-500 font-medium">
                  {activeWorkspace?.name ?? "ProjectFlow"}
                </span>
                <span className="text-slate-400/50">/</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {pageLabel}
                </span>
              </div>

              {/* Mobile quick workspace switcher */}
              <div className="lg:hidden">{renderWorkspaceSelector(false)}</div>
            </div>

            {/* Center Global Search Pill */}
            <button
              type="button"
              onClick={() => setCommandSearchOpen(true)}
              className="hidden md:flex items-center justify-between gap-6 h-9 px-3.5 w-72 lg:w-80 rounded-full liquid-recessed text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-violet-400/40 transition-all cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-violet-400" />
                <span>Search tasks, projects, people...</span>
              </span>
              <kbd className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono">
                ⌘K
              </kbd>
            </button>

            {/* Right Telemetry & Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommandSearchOpen(true)}
                aria-label="Search"
                className="md:hidden w-9 h-9 rounded-xl liquid-surface flex items-center justify-center text-slate-600 dark:text-slate-200 cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>

              <span
                title={connected ? "Real-time Socket.IO active" : "Reconnecting WebSocket"}
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium liquid-recessed text-slate-600 dark:text-slate-300"
              >
                {connected ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse" />
                    <Wifi className="w-3 h-3 text-emerald-400" />
                    <span>Live</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-amber-400" />
                    <span>Syncing</span>
                  </>
                )}
              </span>

              <ThemeToggle compact />

              {process.env.NODE_ENV === "development" && user.email.endsWith("@projectflow.dev") && (
                <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-400/10 dark:text-indigo-200">
                  SAMPLE DATA
                </span>
              )}

              <Link
                href="/settings"
                title="Settings"
                className="hidden sm:flex w-9 h-9 rounded-xl liquid-surface items-center justify-center text-slate-600 dark:text-slate-300 hover:text-violet-400 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>

              {/* Notifications Popover */}
              <LiquidGlassDropdown
                menuClassName="w-80 sm:w-96 p-2.5"
                trigger={
                  <button
                    type="button"
                    aria-label="Notifications"
                    className="relative w-9 h-9 rounded-xl liquid-surface flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-violet-400 transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-amber-400" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[10px] font-bold flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.7)]">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                }
              >
                {(close) => (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-2 pt-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto space-y-1.5 pr-0.5">
                      {notifications.length === 0 ? (
                        <p className="text-center text-xs text-slate-500 py-8">
                          All caught up — no unread alerts.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <LiquidGlassNotification
                            key={n.id}
                            notification={n}
                            onMarkRead={markNotificationRead}
                            onClick={() => {
                              if (!n.isRead) markNotificationRead(n.id);
                              close();
                              if (n.link) {
                                const url = new URL(n.link, "http://localhost");
                                const taskParam = url.searchParams.get("task");
                                if (taskParam) setActiveTaskId(taskParam);
                                router.push(n.link);
                              }
                            }}
                          />
                        ))
                      )}
                    </div>
                    <div className="pt-1.5 border-t border-white/10">
                      <Link
                        href="/notifications"
                        onClick={close}
                        className="block text-center text-xs font-medium text-violet-500 dark:text-violet-300 py-1.5 hover:underline"
                      >
                        Open Notification Inbox →
                      </Link>
                    </div>
                  </div>
                )}
              </LiquidGlassDropdown>

              {/* Profile Menu */}
              <LiquidGlassDropdown
                trigger={
                  <div className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full liquid-surface hover:border-violet-400/40 transition-colors">
                    <LiquidGlassAvatar
                      name={user.name}
                      image={user.image}
                      size="sm"
                      online={connected}
                    />
                    <span className="hidden sm:inline text-xs font-medium text-slate-900 dark:text-white max-w-[110px] truncate">
                      {user.name}
                    </span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </div>
                }
              >
                {(close) => (
                  <div className="space-y-1">
                    <div className="px-3 py-2 border-b border-white/10">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href="/settings"
                      onClick={close}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-white/10"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Profile & Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </LiquidGlassDropdown>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 sm:px-6 pb-10 pt-3 min-w-0">
          {children}
        </main>
      </div>

      <CommandSearchModal />
      <TaskDetailDrawer currentUserId={user.id} />
    </div>
  );
}
