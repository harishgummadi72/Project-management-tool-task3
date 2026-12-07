"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Search,
  Settings,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workspaces", label: "Workspaces", icon: Briefcase },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/search", label: "Search", icon: Search },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function GlassSidebar({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname();
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    setCommandSearchOpen,
  } = useAppStore();

  const renderLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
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
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
              active
                ? "bg-gradient-to-r from-indigo-500/20 to-violet-500/15 text-indigo-600 dark:text-white border border-indigo-500/30 shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/6 hover:text-slate-900 dark:hover:text-white border border-transparent",
              collapsed && "justify-center px-2"
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate flex-1">{item.label}</span>}
            {!collapsed && item.href === "/notifications" && unreadCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-500 text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        );
      })}

      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          setCommandSearchOpen(true);
        }}
        className={cn(
          "w-full mt-3 flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs glass-surface text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer",
          collapsed && "justify-center px-2"
        )}
      >
        <Search className="w-3.5 h-3.5 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">Quick Search</span>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-900/10 dark:bg-white/10 text-[10px] font-mono">
              ⌘K
            </kbd>
          </>
        )}
      </button>
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 h-[calc(100vh-1.5rem)] sticky top-3 ml-3 my-3 glass-panel rounded-3xl transition-all duration-200",
          sidebarCollapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-900/8 dark:border-white/8">
          <Link href="/dashboard">
            <BrandLogo showText={!sidebarCollapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/8 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderLinks(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="relative z-10 w-72 max-w-[82vw] h-full glass-modal flex flex-col"
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-slate-900/8 dark:border-white/10">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderLinks(false, () => setMobileNavOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
