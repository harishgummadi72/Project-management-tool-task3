import React from "react";
import { GlassCard } from "@/components/glass/GlassCard";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
      <GlassCard padding="lg" className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Terms of Service
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Last updated: December 2026
          </p>
        </div>
        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            1. Acceptable Use
          </h2>
          <p>
            You are responsible for safeguarding your credentials and ensuring content uploaded to your workspaces complies with applicable laws and organizational policies.
          </p>
        </section>
        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            2. Workspace Ownership
          </h2>
          <p>
            Workspace Owners retain administrative authority over workspace membership, project visibility, and role assignments (Owner, Admin, Member, Viewer).
          </p>
        </section>
        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            3. Service Availability
          </h2>
          <p>
            ProjectFlow provides collaborative boards, real-time updates, and database persistence on a best-effort or SLA-backed basis depending on your deployment tier.
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
