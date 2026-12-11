"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Layers3,
  LockKeyhole,
  Mail,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import { toast } from "sonner";
import { LiquidGlassButton, LiquidGlassInput } from "@/components/liquid";

const demoAccounts = [
  {
    label: "Admin workspace",
    name: "Alex Rivera",
    email: "alex@projectflow.dev",
    password: "Password123!",
    role: "OWNER",
    initials: "AR",
    color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200",
  },
  {
    label: "Employee workspace",
    name: "Liam Patel",
    email: "liam@projectflow.dev",
    password: "Password123!",
    role: "MEMBER",
    initials: "LP",
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200",
  },
];

export default function SignInPage() {
  const searchParams = useSearchParams();
  const requestedCallback = searchParams.get("callbackUrl") || "/dashboard";
  const callbackUrl = requestedCallback.startsWith("/") && !requestedCallback.startsWith("//")
    ? requestedCallback
    : "/dashboard";
  const oauthError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeDemo, setActiveDemo] = useState<string | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const showDemoAccess = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_ENABLE_DEMO_ACCESS === "true";

  useEffect(() => {
    fetch("/api/auth/providers")
      .then((response) => response.json())
      .then((data) => setGoogleEnabled(Boolean(data.googleEnabled)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (oauthError === "google_not_configured") {
      toast.info("Google sign-in is not configured on this server.");
    } else if (oauthError) {
      toast.error("Sign-in with Google could not be completed.");
    }
  }, [oauthError]);

  async function authenticate(accountEmail = email, accountPassword = password, demoRole?: string) {
    if (!accountEmail.trim() || !accountPassword) {
      toast.error("Enter your work email and password to continue.");
      return;
    }
    setLoading(true);
    setActiveDemo(demoRole ?? null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: accountEmail.trim(), password: accountPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Sign-in failed. Check your details and try again.");
        return;
      }
      toast.success(demoRole ? "Demo workspace ready" : `Welcome back, ${data.user.name}`);
      window.location.assign(callbackUrl);
    } catch {
      toast.error("Unable to reach the sign-in service. Try again in a moment.");
    } finally {
      setLoading(false);
      setActiveDemo(null);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate();
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] w-full max-w-6xl items-center px-4 py-8 sm:px-6 lg:py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="grid w-full overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_32px_90px_-48px_rgba(32,36,62,0.32)] dark:border-white/10 dark:bg-[#191b25] lg:min-h-[690px] lg:grid-cols-[0.92fr_1.08fr]"
      >
        <section className="relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden bg-[#17172a] p-7 text-white sm:p-10 lg:p-12">
          <div className="absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="absolute -bottom-40 -left-20 -z-10 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
          <div>
            <Link href="/" className="inline-flex items-center gap-3" aria-label="ProjectFlow home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Layers3 className="h-5 w-5 text-indigo-200" />
              </span>
              <span className="text-lg font-semibold tracking-tight">ProjectFlow</span>
            </Link>

            <div className="mt-12 max-w-md sm:mt-16 lg:mt-24">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-medium text-indigo-100">
                <Sparkles className="h-3.5 w-3.5" />
                Work moves better together
              </p>
              <h1 className="text-3xl font-semibold leading-[1.12] tracking-tight sm:text-4xl lg:text-[42px]">
                Everything your team needs to move forward.
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
                Bring projects, people, and progress into one calm place to do your best work.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Workflow, label: "Manage projects" },
              { icon: Users, label: "Work as a team" },
              { icon: Check, label: "Track progress" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.055] px-3 py-3 text-xs font-medium text-slate-200">
                <Icon className="h-4 w-4 shrink-0 text-indigo-200" />
                {label}
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute right-8 top-[46%] hidden h-16 w-16 rotate-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] shadow-2xl backdrop-blur md:flex">
            <Workflow className="h-7 w-7 text-indigo-200" />
          </div>
        </section>

        <section className="flex flex-col justify-center px-6 py-9 sm:px-10 lg:px-14 lg:py-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-7">
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">Welcome back</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-[28px]">
                Sign in to ProjectFlow
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Pick up where your team left off.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <LiquidGlassInput
                label="Work email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                leftIcon={<Mail className="h-4 w-4" />}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <LiquidGlassInput
                label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                leftIcon={<LockKeyhole className="h-4 w-4" />}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="rounded p-1 text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />
              <div className="flex justify-end">
                <Link href="/forgot-password" className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-300">
                  Forgot password?
                </Link>
              </div>
              <LiquidGlassButton type="submit" loading={loading} className="w-full">
                Sign in <ArrowRight className="ml-1 h-4 w-4" />
              </LiquidGlassButton>
            </form>

            {googleEnabled && (
              <a href="/api/auth/google" className="mt-3 block">
                <LiquidGlassButton variant="secondary" className="w-full">Continue with Google</LiquidGlassButton>
              </a>
            )}

            {showDemoAccess && (
              <div className="mt-7 border-t border-slate-200 pt-5 dark:border-white/10">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Explore a demo workspace</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Development sample data · separate seeded roles</p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-200">Demo</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {demoAccounts.map((account) => (
                    <button
                      key={account.role}
                      type="button"
                      disabled={loading}
                      onClick={() => void authenticate(account.email, account.password, account.role)}
                      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/50 disabled:cursor-wait disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.025] dark:hover:border-indigo-400/40 dark:hover:bg-indigo-400/[0.06]"
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${account.color}`}>
                        {account.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold text-slate-900 dark:text-white">{activeDemo === account.role ? "Signing in…" : account.label}</span>
                        <span className="mt-0.5 block truncate text-[10px] text-slate-500 dark:text-slate-400">{account.name}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              New to ProjectFlow?{" "}
              <Link href="/signup" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Create an account</Link>
            </p>
          </div>
        </section>
      </motion.div>
    </div>
  );
}
