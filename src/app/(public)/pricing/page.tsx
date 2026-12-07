import React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";

const plans = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    desc: "Ideal for solo builders and early-stage teams.",
    highlight: false,
    items: [
      "Up to 3 workspaces",
      "Unlimited Kanban tasks & checklists",
      "Real-time WebSocket updates",
      "Light, Dark & System themes",
      "5 MB attachment limit",
    ],
  },
  {
    name: "Pro",
    price: "$14",
    period: "per user / month",
    desc: "Built for fast-moving product and engineering teams.",
    highlight: true,
    items: [
      "Unlimited workspaces & projects",
      "Board, List, Calendar & Timeline views",
      "Workspace analytics & workload charts",
      "S3-compatible attachment storage",
      "Granular Owner/Admin/Member/Viewer RBAC",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "annual contract",
    desc: "Dedicated infrastructure, compliance, and onboarding.",
    highlight: false,
    items: [
      "Dedicated PostgreSQL & Socket.IO cluster",
      "Custom OAuth / SSO integration",
      "Extended activity audit retention",
      "Priority SLA & dedicated engineering support",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white">
          Simple, predictable pricing
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Start collaborating free in seconds. Upgrade only when your organization needs more scale.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <GlassCard
            key={plan.name}
            variant={plan.highlight ? "highlight" : "default"}
            className="flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  {plan.name}
                </h2>
                {plan.highlight && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500 text-white">
                    Most Popular
                  </span>
                )}
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-slate-900 dark:text-white">
                  {plan.price}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {plan.period}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                {plan.desc}
              </p>

              <ul className="mt-6 space-y-2.5">
                {plan.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <Check className="w-4 h-4 text-indigo-500 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <Link href={plan.name === "Enterprise" ? "/contact" : "/signup"}>
              <GlassButton
                variant={plan.highlight ? "primary" : "secondary"}
                className="w-full"
              >
                {plan.name === "Enterprise" ? "Contact Sales" : "Get Started"}
              </GlassButton>
            </Link>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
