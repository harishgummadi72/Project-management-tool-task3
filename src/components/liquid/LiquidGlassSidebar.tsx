"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Search,
  Settings,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/glass/BrandLogo";

const adminNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, accent: "" },
  { href: "/workspaces", label: "Workspaces", icon: Briefcase, accent: "" },
  { href: "/projects", label: "Projects", icon: FolderKanban, accent: "" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, accent: "" },
];

const employeeNav = [
  { href: "/dashboard", label: "My overview", icon: LayoutDashboard, accent: "" },
  { href: "/projects", label: "My projects", icon: FolderKanban, accent: "" },
  { href: "/calendar", label: "My calendar", icon: Calendar, accent: "" },
  { href: "/notifications", label: "Inbox", icon: Inbox, accent: "" },
];

const utilityNav = [
  { href: "/search", label: "Search", icon: Search, accent: "" },
  { href: "/settings", label: "Settings", icon: Settings, accent: "" },
];

export function LiquidGlassSidebar({
  unreadCount = 0,
  workspaceSelector,
  workspaceRole,
}: {
  unreadCount?: number;
  workspaceSelector?: (collapsed: boolean) => React.ReactNode;
  workspaceRole?: string;
}) {
  const pathname = usePathname();
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    setCommandSearchOpen,
  } = useAppStore();

  const renderLinkItem = (
    item: {
      href: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      accent: string;
    },
    collapsed: boolean,
    onNavigate?: () => void
  ) => {
    const Icon = item.icon;
    const active =
      pathname === item.href || pathname.startsWith(`${item.href}/`);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={cn(
          "relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors",
          active
            ? "text-slate-900 dark:text-white"
            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white",
          collapsed && "justify-center px-2"
        )}
      >
        {active && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="absolute inset-0 rounded-xl bg-indigo-500/[0.09] border border-indigo-500/[0.12] -z-10"
          />
        )}
        <Icon
          className={cn(
            "w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110",
            active
              ? "text-indigo-600 dark:text-indigo-300"
              : "text-slate-500 dark:text-slate-400"
          )}
        />
        {!collapsed && <span className="truncate flex-1">{item.label}</span>}
        {!collapsed && item.href === "/notifications" && unreadCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.6)]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  const renderContent = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex-1 flex flex-col justify-between overflow-y-auto px-2.5 py-3">
      <div className="space-y-4">
        {workspaceSelector && (
          <div className="px-0.5">{workspaceSelector(collapsed)}</div>
        )}

        <nav className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Workspace
            </p>
          )}
          {(workspaceRole === "OWNER" || workspaceRole === "ADMIN" ? adminNav : employeeNav)
            .map((item) => renderLinkItem(item, collapsed, onNavigate))}
        </nav>

        <nav className="space-y-1 pt-2 border-t border-slate-900/6 dark:border-white/[0.07]">
          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Utilities
            </p>
          )}
          {utilityNav.map((item) => renderLinkItem(item, collapsed, onNavigate))}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          setCommandSearchOpen(true);
        }}
        className={cn(
          "mt-4 w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs liquid-recessed text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-violet-400/35 transition-all cursor-pointer",
          collapsed && "justify-center px-2"
        )}
      >
        <Search className="w-3.5 h-3.5 shrink-0 text-violet-400" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">Command Palette</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono">
              ⌘K
            </kbd>
          </>
        )}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Spatial Sidebar */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 76 : 264 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="hidden lg:flex flex-col shrink-0 h-[calc(100vh-1.5rem)] sticky top-3 ml-3 my-3 liquid-chrome liquid-rim rounded-[26px] overflow-hidden"
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-900/6 dark:border-white/[0.08]">
          <Link href="/dashboard" className="overflow-hidden">
            <BrandLogo showText={!sidebarCollapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderContent(sidebarCollapsed)}
      </motion.aside>

      {/* Mobile Glass Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 w-72 max-w-[84vw] h-full liquid-overlay flex flex-col"
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderContent(false, () => setMobileNavOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
