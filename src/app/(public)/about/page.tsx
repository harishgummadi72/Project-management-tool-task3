import React from "react";
import Link from "next/link";
import { Layers, Shield, Sparkles, Users } from "lucide-react";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="space-y-4 text-center max-w-3xl mx-auto">
        <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white">
          Calm clarity for ambitious teams
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          ProjectFlow was designed around a simple conviction: project management tools should feel fast, tactile, and focused—never cluttered or fragmented.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <GlassCard>
          <Layers className="w-6 h-6 text-indigo-500 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Spatial Liquid Glass Craft
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Our layered glass hierarchy separates structural navigation from active task cards so high-density schedules stay readable in both dark and light environments.
          </p>
        </GlassCard>
        <GlassCard>
          <Users className="w-6 h-6 text-violet-500 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Multiplayer by Default
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Every workspace action persists atomically in PostgreSQL and broadcasts over authenticated WebSocket rooms so distributed teams stay aligned without refreshing.
          </p>
        </GlassCard>
        <GlassCard>
          <Shield className="w-6 h-6 text-emerald-500 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Security Without Friction
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            From server-enforced RBAC checks and sanitized discussions to magic-byte file verification, security is woven into every layer of the stack.
          </p>
        </GlassCard>
        <GlassCard>
          <Sparkles className="w-6 h-6 text-amber-500 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Built for Desktop & Mobile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Whether triaging sprints on an ultrawide display or updating a task from your phone, every panel adapts cleanly to the viewport.
          </p>
        </GlassCard>
      </div>

      <div className="text-center">
        <Link href="/contact">
          <GlassButton variant="secondary" size="lg">
            Get in Touch
          </GlassButton>
        </Link>
      </div>
    </div>
  );
}
