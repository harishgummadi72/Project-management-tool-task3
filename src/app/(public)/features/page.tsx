import React from "react";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  Calendar,
  FolderKanban,
  Lock,
  MessageSquare,
  Paperclip,
  Search,
  Users,
  Zap,
} from "lucide-react";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";

const sections = [
  {
    icon: FolderKanban,
    title: "Drag-and-Drop Kanban & Multi-View Projects",
    desc: "Manage work across Backlog, To Do, In Progress, In Review, and Done columns—or switch seamlessly to List, Calendar, and Timeline views.",
  },
  {
    icon: Zap,
    title: "Live WebSocket Collaboration",
    desc: "Powered by authenticated Socket.IO rooms so task creations, movements, assignments, and comments reflect instantly across teammates' screens.",
  },
  {
    icon: Users,
    title: "Workspaces & Granular RBAC",
    desc: "Organize teams into isolated workspaces with Owner, Admin, Member, and Viewer permissions validated on every backend request.",
  },
  {
    icon: MessageSquare,
    title: "Comments, @Mentions & Activity Audits",
    desc: "Collaborate directly inside every task panel with sanitized comments, edit indicators, @mention notifications, and complete audit logs.",
  },
  {
    icon: Paperclip,
    title: "Verified File Attachments",
    desc: "Attach images, PDFs, and documents validated via server-side magic-byte inspection with S3 or protected local storage.",
  },
  {
    icon: Calendar,
    title: "Month, Week & Day Calendar",
    desc: "Track upcoming and overdue deadlines visually and reschedule tasks directly into PostgreSQL.",
  },
  {
    icon: Search,
    title: "Global Command Search (⌘K)",
    desc: "Filter across projects, tasks, members, and labels by status, priority, assignee, or due date in milliseconds.",
  },
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    desc: "Monitor completion velocity, overdue tasks, project progress, and member workload computed from live database records.",
  },
  {
    icon: Bell,
    title: "Smart Notifications",
    desc: "Receive instant in-app notifications for assignments, @mentions, comments, and workspace invitations.",
  },
  {
    icon: Lock,
    title: "Production Security Baseline",
    desc: "Bcrypt password hashing, HTTP-only signed sessions stored in PostgreSQL, sliding-window rate limits, and XSS sanitization.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="inline-block px-3.5 py-1 rounded-full glass-surface text-xs font-medium text-indigo-600 dark:text-indigo-300">
          Platform Capabilities
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white">
          Everything your team needs to plan and deliver
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Built end-to-end with Next.js App Router, PostgreSQL, Prisma, dnd-kit, and Socket.IO.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sections.map((item) => {
          const Icon = item.icon;
          return (
            <GlassCard key={item.title} hoverable className="flex gap-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center text-indigo-600 dark:text-indigo-300 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </GlassCard>
          );
        })}
      </div>

      <div className="text-center pt-4">
        <Link href="/signup">
          <GlassButton size="lg">Start Building with ProjectFlow</GlassButton>
        </Link>
      </div>
    </div>
  );
}
