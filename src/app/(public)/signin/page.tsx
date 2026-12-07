"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput } from "@/components/glass/GlassInput";

export default function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const oauthError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((d) => setGoogleEnabled(Boolean(d.googleEnabled)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (oauthError === "google_not_configured") {
      toast.info("Google OAuth credentials are not configured on this server.");
    } else if (oauthError) {
      toast.error("Sign-in with Google could not be completed.");
    }
  }, [oauthError]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Sign in failed");
        return;
      }
      toast.success(`Welcome back, ${data.user.name}`);
      window.location.assign(callbackUrl);
    } catch {
      toast.error("Unable to reach authentication server");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setEmail("alex@projectflow.dev");
    setPassword("Password123!");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <GlassCard padding="lg" className="space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sign in to your ProjectFlow workspace
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <GlassInput
            label="Email Address"
            type="email"
            placeholder="you@company.com"
            leftIcon={<Mail className="w-4 h-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <GlassInput
            label="Password"
            type={showPw ? "text" : "password"}
            placeholder="••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <GlassButton type="submit" loading={loading} className="w-full">
            Sign In
            <ArrowRight className="w-4 h-4 ml-1" />
          </GlassButton>
        </form>

        {googleEnabled && (
          <a href="/api/auth/google" className="block">
            <GlassButton variant="secondary" className="w-full">
              Continue with Google
            </GlassButton>
          </a>
        )}

        <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 space-y-3">
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium glass-surface text-indigo-600 dark:text-indigo-300 hover:border-indigo-400/50 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Fill Demo Account (alex@projectflow.dev)
          </button>

          <p className="text-center text-xs text-slate-600 dark:text-slate-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
