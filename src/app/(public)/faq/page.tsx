"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";

const faqItems = [
  {
    q: "How do workspaces and projects relate in ProjectFlow?",
    a: "Workspaces represent your organization or team. Inside a workspace, you can create multiple projects—each with its own Kanban board, columns, members, labels, calendar, and analytics.",
  },
  {
    q: "What roles are supported?",
    a: "Workspaces and projects support four roles: OWNER (full administrative control), ADMIN (manage members, settings, and projects), MEMBER (create/edit/move tasks and comment), and VIEWER (read-only access).",
  },
  {
    q: "How does real-time collaboration work?",
    a: "Every authenticated browser session establishes a Socket.IO connection verified against PostgreSQL. Changes are committed to PostgreSQL first and then broadcast only to authorized project and workspace rooms.",
  },
  {
    q: "What file types can be uploaded to tasks?",
    a: "ProjectFlow supports images (PNG, JPEG, GIF, WEBP), PDFs, and office/text documents (DOCX, XLSX, PPTX, ZIP, TXT, CSV, MD, JSON) up to 10 MB, verified by server-side magic-byte inspection.",
  },
  {
    q: "Can I deploy ProjectFlow on Vercel or self-host it?",
    a: "Yes. You can deploy the full Next.js + Socket.IO unified server on any persistent Node.js host (Railway, Render, Fly.io, VPS) with PostgreSQL and S3, or deploy Next.js to Vercel paired with a dedicated Socket.IO service.",
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Answers on architecture, collaboration, permissions, and deployment.
        </p>
      </div>

      <div className="space-y-3">
        {faqItems.map((item, i) => {
          const open = openIdx === i;
          return (
            <GlassCard key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : i)}
                className="w-full flex items-center justify-between gap-4 text-left font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </button>
              {open && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.a}
                </p>
              )}
            </GlassCard>
          );
        })}
      </div>

      <div className="text-center">
        <Link href="/contact">
          <GlassButton variant="secondary">Still have questions? Contact us</GlassButton>
        </Link>
      </div>
    </div>
  );
}
