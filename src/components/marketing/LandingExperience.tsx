"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  FolderKanban,
  Layers,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import {
  floating,
  glassReveal,
  slideUp,
  staggerContainer,
} from "@/lib/motion";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassPanel } from "@/components/glass/GlassPanel";
import { GlassAvatarGroup } from "@/components/glass/GlassAvatar";

const mockupTabs = [
  {
    id: "board",
    label: "Kanban Board",
    columns: [
      {
        name: "To Do",
        dot: "#3b82f6",
        tasks: [
          { title: "Spatial notification tray", priority: "Medium", due: "Dec 12" },
          { title: "Role permission matrix", priority: "High", due: "Dec 14" },
        ],
      },
      {
        name: "In Progress",
        dot: "#8b5cf6",
        tasks: [
          { title: "Live Socket.IO board sync", priority: "Urgent", due: "Tomorrow" },
          { title: "Glass contrast refinement", priority: "High", due: "Dec 11" },
        ],
      },
      {
        name: "Done",
        dot: "#10b981",
        tasks: [
          { title: "PostgreSQL schema & RBAC", priority: "High", due: "Shipped" },
          { title: "Adaptive theme tokens", priority: "Low", due: "Shipped" },
        ],
      },
    ],
  },
  {
    id: "analytics",
    label: "Velocity & Analytics",
    metrics: [
      { label: "Completion Rate", value: "84%", delta: "+12% this sprint" },
      { label: "Active Tasks", value: "38", delta: "6 due this week" },
      { label: "Team Velocity", value: "42 pts", delta: "On schedule" },
    ],
  },
  {
    id: "calendar",
    label: "Schedule & Deadlines",
    events: [
      { day: "Mon 09", title: "Design System Review", tag: "Milestone" },
      { day: "Wed 11", title: "Realtime Sync QA Sign-off", tag: "Urgent" },
      { day: "Fri 13", title: "v2.4 Production Release", tag: "Launch" },
    ],
  },
];

const featureHighlights = [
  {
    icon: FolderKanban,
    title: "Spatial Kanban Boards",
    desc: "Drag-and-drop cards across customizable columns with optimistic updates and PostgreSQL transactions.",
  },
  {
    icon: Zap,
    title: "True Real-Time Sync",
    desc: "Authorized Socket.IO workspace and project rooms stream task moves, edits, and comments instantly.",
  },
  {
    icon: ShieldCheck,
    title: "Granular Role Control",
    desc: "Owner, Admin, Member, and Viewer permissions enforced on every REST endpoint and WebSocket room.",
  },
  {
    icon: MessageSquare,
    title: "Contextual Discussions",
    desc: "Threaded comments with @mentions, sanitized formatting, checklists, and verified file attachments.",
  },
  {
    icon: Calendar,
    title: "Unified Calendar & Timeline",
    desc: "Switch effortlessly between Board, List, Calendar, and Timeline views to keep deadlines visible.",
  },
  {
    icon: BarChart3,
    title: "Live Workload Analytics",
    desc: "Track completion trends, overdue risk, and per-member workload backed by live database queries.",
  },
];

const demoTestimonials = [
  {
    quote:
      "ProjectFlow gave our engineering and design teams a single calm surface where specs, tasks, and live reviews stay in lockstep.",
    author: "Elena Rostova",
    role: "VP of Product, Orbit Labs (Demo)",
  },
  {
    quote:
      "Moving a card on our sprint board updates everyone's screen in milliseconds without a single page refresh.",
    author: "Marcus Vance",
    role: "Staff Engineer, Northstar Systems (Demo)",
  },
  {
    quote:
      "The Liquid Glass clarity makes dense schedules feel effortless to scan on both desktop monitors and mobile devices.",
    author: "Priya Nair",
    role: "Design Lead, Kinetic Studio (Demo)",
  },
];

const faqs = [
  {
    q: "How does ProjectFlow handle team permissions?",
    a: "Every workspace and project enforces four role levels (Owner, Admin, Member, Viewer) on the server, ensuring users only access authorized workspaces, projects, and attachments.",
  },
  {
    q: "Are updates synchronized in real time?",
    a: "Yes. ProjectFlow pairs PostgreSQL persistence with authenticated Socket.IO rooms so task moves, assignments, comments, and notifications appear instantly for teammates.",
  },
  {
    q: "Can we switch between Kanban, List, Calendar, and Timeline?",
    a: "Yes. Every project includes Board, List, Calendar, and Timeline views backed by the same underlying tasks and dates.",
  },
];

export function LandingExperience({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeTab, setActiveTab] = useState<"board" | "analytics" | "calendar">("board");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="relative">
      {/* Ambient floating gradient orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <motion.div
          variants={floating}
          initial="initial"
          animate="animate"
          className="absolute -top-24 left-[12%] w-96 h-96 rounded-full bg-indigo-500/20 blur-[120px]"
        />
        <motion.div
          variants={floating}
          initial="initial"
          animate="animate"
          transition={{ delay: 1.5 }}
          className="absolute top-[28%] right-[8%] w-80 h-80 rounded-full bg-violet-500/20 blur-[120px]"
        />
      </div>

      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="text-center max-w-4xl mx-auto space-y-6"
        >
          <motion.div variants={slideUp} className="inline-flex">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-surface text-xs font-medium text-indigo-600 dark:text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Generation Liquid Glass Workspace
            </span>
          </motion.div>

          <motion.h1
            variants={slideUp}
            className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.06]"
          >
            Make great work{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-blue-500 bg-clip-text text-transparent">
              happen together.
            </span>
          </motion.h1>

          <motion.p
            variants={slideUp}
            className="text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed"
          >
            Plan projects, organize tasks, collaborate with your team, and turn
            ambitious ideas into real results.
          </motion.p>

          <motion.div
            variants={slideUp}
            className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2"
          >
            <Link href={isAuthenticated ? "/dashboard" : "/signup"} className="w-full sm:w-auto">
              <GlassButton size="lg" className="w-full sm:w-auto">
                Get Started
                <ArrowRight className="w-4 h-4 ml-1" />
              </GlassButton>
            </Link>
            <Link href="/features" className="w-full sm:w-auto">
              <GlassButton variant="secondary" size="lg" className="w-full sm:w-auto">
                Explore Features
              </GlassButton>
            </Link>
          </motion.div>

          <motion.div
            variants={slideUp}
            className="flex flex-wrap items-center justify-center gap-2.5 pt-3 text-xs"
          >
            {[
              { icon: Users, label: "Group Projects & RBAC", color: "text-indigo-500" },
              { icon: FolderKanban, label: "Kanban Boards & Task Cards", color: "text-violet-500" },
              { icon: CheckCircle2, label: "Task Assignment", color: "text-emerald-500" },
              { icon: MessageSquare, label: "Task Comments & @Mentions", color: "text-blue-500" },
              { icon: Zap, label: "WebSocket Real-Time Updates", color: "text-amber-500" },
              { icon: Bell, label: "Live Notifications", color: "text-pink-500" },
            ].map((pill) => {
              const Icon = pill.icon;
              return (
                <span
                  key={pill.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-surface text-slate-700 dark:text-slate-200 font-medium"
                >
                  <Icon className={`w-3.5 h-3.5 ${pill.color}`} />
                  {pill.label}
                </span>
              );
            })}
          </motion.div>
        </motion.div>

        {/* INTERACTIVE PRODUCT MOCKUP */}
        <motion.div
          variants={glassReveal}
          initial="hidden"
          animate="visible"
          className="mt-14 sm:mt-16"
        >
          <div className="glass-panel rounded-3xl p-3 sm:p-5 relative overflow-hidden">
            {/* Mockup Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-900/8 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                  Nova Studio · Liquid Glass OS
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-900/5 dark:bg-white/5 p-1 rounded-xl">
                {mockupTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setActiveTab(tab.id as "board" | "analytics" | "calendar")
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? "bg-indigo-500 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <GlassAvatarGroup
                  users={[
                    { id: "1", name: "Alex Rivera" },
                    { id: "2", name: "Maya Chen" },
                    { id: "3", name: "Liam Patel" },
                    { id: "4", name: "Sofia Lindqvist" },
                  ]}
                  max={3}
                />
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/20">
                  Live Sync
                </span>
              </div>
            </div>

            {/* Mockup Body */}
            {activeTab === "board" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {mockupTabs[0].columns!.map((col) => (
                  <div
                    key={col.name}
                    className="rounded-2xl bg-white/35 dark:bg-slate-900/45 border border-slate-900/8 dark:border-white/8 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: col.dot }}
                        />
                        {col.name}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {col.tasks.length}
                      </span>
                    </div>
                    {col.tasks.map((t) => (
                      <GlassCard key={t.title} padding="sm" hoverable>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                            {t.priority}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t.due}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {t.title}
                        </p>
                      </GlassCard>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {activeTab === "analytics" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4">
                {mockupTabs[1].metrics!.map((m) => (
                  <GlassCard key={m.label} variant="highlight">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.label}
                    </p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                      {m.value}
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2">
                      {m.delta}
                    </p>
                  </GlassCard>
                ))}
              </div>
            )}

            {activeTab === "calendar" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4">
                {mockupTabs[2].events!.map((ev) => (
                  <GlassCard key={ev.title}>
                    <span className="text-[11px] font-mono text-indigo-500 dark:text-indigo-300">
                      {ev.day}
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                      {ev.title}
                    </p>
                    <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300">
                      {ev.tag}
                    </span>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </section>

      {/* FEATURE GRID */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Engineered for high-velocity teams
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3">
            Every surface combines tactile glass depth with real-time database persistence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featureHighlights.map((f) => {
            const Icon = f.icon;
            return (
              <GlassCard key={f.title} hoverable className="flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {f.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* COLLABORATION SHOWCASE */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <GlassPanel className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              <Users className="w-4 h-4" />
              Built for Collaboration
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Invite teammates, assign ownership, and watch progress unfold live.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Manage multiple workspaces with role-based permissions, @mention colleagues in task threads, attach verified assets, and stay notified across every milestone.
            </p>
            <div className="pt-2">
              <Link href="/signup">
                <GlassButton>
                  Create Free Workspace
                  <ArrowRight className="w-4 h-4 ml-1" />
                </GlassButton>
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <GlassCard padding="sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Maya Chen assigned &ldquo;Harden Socket.IO room middleware&rdquo;
                </span>
                <span className="text-[11px] text-indigo-500">Just now</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Broadcasted to authorized workspace members over Socket.IO
              </p>
            </GlassCard>
            <GlassCard padding="sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Alex Rivera moved task to In Review
                </span>
                <span className="text-[11px] text-emerald-500">Persisted</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Atomic PostgreSQL transaction + activity audit log recorded
              </p>
            </GlassCard>
          </div>
        </GlassPanel>
      </section>

      {/* DEMO TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Showcase Testimonials (Demo Content)
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2">
            Designed around modern product teams
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {demoTestimonials.map((item) => (
            <GlassCard key={item.author} className="flex flex-col justify-between gap-4">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {item.author}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {item.role}
                </p>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <div className="text-center max-w-xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Transparent plans for every stage
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Start free and scale with unlimited projects and real-time collaboration.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              name: "Starter",
              price: "$0",
              desc: "For individuals and small teams getting organized.",
              features: ["Up to 3 workspaces", "Kanban & List views", "Real-time comments"],
              highlight: false,
            },
            {
              name: "Pro",
              price: "$14",
              desc: "For growing teams shipping products weekly.",
              features: [
                "Unlimited workspaces & projects",
                "Calendar, Timeline & Analytics",
                "Role-based permissions & S3 storage",
              ],
              highlight: true,
            },
            {
              name: "Enterprise",
              price: "Custom",
              desc: "For organizations requiring dedicated SLAs & SSO.",
              features: [
                "Dedicated PostgreSQL & Socket cluster",
                "Audit logs & custom security policies",
                "Priority onboarding support",
              ],
              highlight: false,
            },
          ].map((tier) => (
            <GlassCard
              key={tier.name}
              variant={tier.highlight ? "highlight" : "default"}
              className="flex flex-col justify-between gap-6"
            >
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {tier.name}
                </h3>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                  {tier.price}
                  {tier.price.startsWith("$") && (
                    <span className="text-xs font-normal text-slate-500"> / user / mo</span>
                  )}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                  {tier.desc}
                </p>
                <ul className="mt-4 space-y-2">
                  {tier.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <Check className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/signup">
                <GlassButton
                  variant={tier.highlight ? "primary" : "secondary"}
                  className="w-full"
                >
                  Get Started
                </GlassButton>
              </Link>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* FAQ PREVIEW */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <GlassCard key={item.q} padding="sm">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </GlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
