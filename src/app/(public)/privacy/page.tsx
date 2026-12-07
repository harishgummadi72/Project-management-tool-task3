import React from "react";
import { GlassCard } from "@/components/glass/GlassCard";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
      <GlassCard padding="lg" className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Last updated: December 2026
          </p>
        </div>
        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            1. Data We Collect
          </h2>
          <p>
            ProjectFlow stores the account information you provide (name, email, hashed password, optional profile metadata) alongside the workspaces, projects, tasks, comments, and attachments created by your team.
          </p>
        </section>
        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            2. Security & Session Storage
          </h2>
          <p>
            Passwords are hashed using bcrypt before storage and never kept in plaintext. Active sessions use HTTP-only, SameSite-protected signed cookies backed by revocable PostgreSQL session records.
          </p>
        </section>
        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            3. Access Control & Attachments
          </h2>
          <p>
            Uploaded files are verified via server-side signature inspection and only served to authenticated users who hold membership in the associated project or workspace.
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
