"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  FolderKanban,
  Layers,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  glassReveal,
  maskHeadingReveal,
  slideUp,
  staggerContainer,
} from "@/lib/motion";
import {
  LiquidGlassAvatarGroup,
  LiquidGlassButton,
  LiquidGlassCard,
  LiquidGlassSurface,
} from "@/components/liquid";

const mockupTabs = [
  {
    id: "board",
    label: "Spatial Kanban",
    columns: [
      {
        name: "To Do",
        dot: "#60a5fa",
        tasks: [
          {
            title: "Spatial notification tray",
            priority: "Medium",
            due: "Dec 12",
            comments: 2,
          },
          {
            title: "Role permission matrix",
            priority: "High",
            due: "Dec 14",
            comments: 4,
          },
        ],
      },
      {
        name: "In Progress",
        dot: "#8b5cf6",
        tasks: [
          {
            title: "Live Socket.IO board sync",
            priority: "Urgent",
            due: "Tomorrow",
            comments: 7,
          },
          {
            title: "Glass refraction polish",
            priority: "High",
            due: "Dec 11",
            comments: 3,
          },
        ],
      },
      {
        name: "Done",
        dot: "#10b981",
        tasks: [
          {
            title: "PostgreSQL schema & RBAC",
            priority: "High",
            due: "Shipped",
            comments: 5,
          },
          {
            title: "Adaptive glass tokens",
            priority: "Low",
            due: "Shipped",
            comments: 1,
          },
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
    label: "Deadlines",
    events: [
      { day: "Mon 09", title: "Design System Review", tag: "Milestone" },
      { day: "Wed 11", title: "Realtime Sync QA Sign-off", tag: "Urgent" },
      { day: "Fri 13", title: "v2.4 Production Release", tag: "Launch" },
    ],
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
      {/* HERO SECTION */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 sm:pt-20 pb-16 sm:pb-24">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="text-center max-w-4xl mx-auto space-y-6"
        >
          <motion.div variants={slideUp} className="inline-flex">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full liquid-surface liquid-rim text-xs font-medium text-violet-600 dark:text-violet-300">
              <Sparkles className="w-3.5 h-3.5" />
              Spatial Liquid Glass Collaboration
            </span>
          </motion.div>

          <motion.h1
            variants={maskHeadingReveal}
            className="text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.03]"
          >
            Make great work{" "}
            <span className="bg-gradient-to-r from-cyan-400 via-sky-400 via-emerald-400 to-rose-400 bg-clip-text text-transparent">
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
              <LiquidGlassButton size="lg" className="w-full sm:w-auto rounded-full px-7">
                Get Started
                <ArrowRight className="w-4 h-4 ml-1" />
              </LiquidGlassButton>
            </Link>
            <Link href="/features" className="w-full sm:w-auto">
              <LiquidGlassButton
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto rounded-full px-7"
              >
                Explore Features
              </LiquidGlassButton>
            </Link>
          </motion.div>

          <motion.div
            variants={slideUp}
            className="flex flex-wrap items-center justify-center gap-2 pt-3 text-xs"
          >
            {[
              { label: "Group Projects", dot: "bg-cyan-400" },
              { label: "Kanban Boards & Cards", dot: "bg-sky-400" },
              { label: "Task Assignment", dot: "bg-emerald-400" },
              { label: "Task Comments & @Mentions", dot: "bg-amber-400" },
              { label: "WebSocket Real-Time Sync", dot: "bg-rose-400" },
              { label: "Live Notifications", dot: "bg-fuchsia-400" },
            ].map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-recessed text-[11px] font-medium text-slate-700 dark:text-slate-200"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                {item.label}
              </span>
            ))}
          </motion.div>
        </motion.div>

        {/* INTERACTIVE SPATIAL WORKSPACE PREVIEW */}
        <motion.div
          variants={glassReveal}
          initial="hidden"
          animate="visible"
          className="mt-14 sm:mt-18"
        >
          <LiquidGlassSurface
            elevation="chrome"
            rounded="3xl"
            className="p-3.5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-violet-400" />
                  Nova Studio · Liquid Glass OS
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-full liquid-recessed">
                {mockupTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setActiveTab(tab.id as "board" | "analytics" | "calendar")
                    }
                    className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? "bg-violet-500 text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-300 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="hidden sm:flex items-center gap-2.5">
                <LiquidGlassAvatarGroup
                  users={[
                    { id: "1", name: "Alex Rivera" },
                    { id: "2", name: "Maya Chen" },
                    { id: "3", name: "Liam Patel" },
                    { id: "4", name: "Sofia Lindqvist" },
                  ]}
                  max={3}
                />
                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live WebSocket
                </span>
              </div>
            </div>

            {activeTab === "board" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {mockupTabs[0].columns!.map((col) => (
                  <div
                    key={col.name}
                    className="rounded-2xl liquid-recessed p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: col.dot }}
                        />
                        {col.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {col.tasks.length}
                      </span>
                    </div>
                    {col.tasks.map((t) => (
                      <LiquidGlassCard key={t.title} padding="sm" hoverable>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-500 dark:text-violet-300">
                            {t.priority}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {t.due}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {t.title}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> {t.comments}
                          </span>
                          <span>Assigned</span>
                        </div>
                      </LiquidGlassCard>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {activeTab === "analytics" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4">
                {mockupTabs[1].metrics!.map((m) => (
                  <LiquidGlassCard key={m.label} variant="highlight">
                    <p className="text-xs uppercase tracking-wider text-slate-400">
                      {m.label}
                    </p>
                    <p className="text-4xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white mt-2">
                      {m.value}
                    </p>
                    <p className="text-xs text-emerald-400 mt-2">{m.delta}</p>
                  </LiquidGlassCard>
                ))}
              </div>
            )}

            {activeTab === "calendar" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4">
                {mockupTabs[2].events!.map((ev) => (
                  <LiquidGlassCard key={ev.title}>
                    <span className="text-[11px] font-mono text-violet-400">
                      {ev.day}
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1.5">
                      {ev.title}
                    </p>
                    <span className="inline-block mt-2.5 text-[10px] px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300">
                      {ev.tag}
                    </span>
                  </LiquidGlassCard>
                ))}
              </div>
            )}
          </LiquidGlassSurface>
        </motion.div>
      </section>

      {/* ASYMMETRIC BENTO SHOWCASE (NO GENERIC 3-COL GRID) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <LiquidGlassCard variant="highlight" className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-violet-400">
                <FolderKanban className="w-4 h-4" />
                Spatial Kanban & Multi-View
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Fluid drag-and-drop boards backed by atomic PostgreSQL sync.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Move cards between Backlog, To Do, In Progress, In Review, and Done with optimistic UI updates, automatic rollback on error, and instant switching to List, Calendar, and Timeline views.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {["Board", "List", "Calendar", "Timeline"].map((v) => (
                <span key={v} className="px-3 py-1 rounded-full liquid-recessed text-xs font-medium">
                  {v}
                </span>
              ))}
            </div>
          </LiquidGlassCard>

          <LiquidGlassCard className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-sky-400">
                <Zap className="w-4 h-4" />
                Socket.IO WebSockets
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Multiplayer without page refreshes.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Cookie-authenticated WebSocket rooms broadcast task updates, comments, @mentions, and notifications directly to authorized teammates.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl liquid-recessed flex items-center justify-between text-xs">
              <span className="text-slate-300">Room authorization</span>
              <span className="text-emerald-400 font-mono">Verified via DB</span>
            </div>
          </LiquidGlassCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <LiquidGlassCard className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                Granular RBAC
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Owner, Admin, Member & Viewer isolation.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Workspaces, projects, and uploaded attachments enforce permission checks on every API endpoint and WebSocket room join.
              </p>
            </div>
          </LiquidGlassCard>

          <LiquidGlassCard className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-indigo-400">
                <BarChart3 className="w-4 h-4" />
                Live Analytics & Discussions
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Real-time workload charts, checklists, and @mention threads.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Inspect completion velocity, overdue risk, and team workload while collaborating inside every task panel with sanitized comments and verified file uploads.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/signup">
                <LiquidGlassButton size="sm" className="rounded-full">
                  Launch Your Workspace
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </LiquidGlassButton>
              </Link>
            </div>
          </LiquidGlassCard>
        </div>
      </section>

      {/* DEMO TESTIMONIALS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-400">
              Showcase (Demo Content)
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white mt-1">
              Crafted for high-output product teams
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {demoTestimonials.map((item) => (
            <LiquidGlassCard key={item.author} className="flex flex-col justify-between gap-5">
              <p className="text-base text-slate-700 dark:text-slate-200 leading-relaxed">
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
            </LiquidGlassCard>
          ))}
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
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
            <LiquidGlassCard
              key={tier.name}
              variant={tier.highlight ? "highlight" : "default"}
              className="flex flex-col justify-between gap-6"
            >
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {tier.name}
                </h3>
                <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white mt-2">
                  {tier.price}
                  {tier.price.startsWith("$") && (
                    <span className="text-xs font-normal text-slate-400"> / user / mo</span>
                  )}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  {tier.desc}
                </p>
                <ul className="mt-5 space-y-2">
                  {tier.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <Check className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/signup">
                <LiquidGlassButton
                  variant={tier.highlight ? "primary" : "secondary"}
                  className="w-full"
                >
                  Get Started
                </LiquidGlassButton>
              </Link>
            </LiquidGlassCard>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <LiquidGlassCard key={item.q} padding="sm">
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
              </LiquidGlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
