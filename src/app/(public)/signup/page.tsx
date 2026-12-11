"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, Mail, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { glassReveal } from "@/lib/motion";
import {
  LiquidGlassButton,
  LiquidGlassCard,
  LiquidGlassInput,
} from "@/components/liquid";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((d) => setGoogleEnabled(Boolean(d.googleEnabled)))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detailMsg = Array.isArray(data.details)
          ? data.details.map((d: { message: string }) => d.message).join(". ")
          : null;
        setErrorMsg(detailMsg || data.error || "Registration failed");
        return;
      }

      toast.success("Account created! Welcome to ProjectFlow.");
      if (data.verificationPreviewUrl) {
        console.info("Verification URL:", data.verificationPreviewUrl);
      }
      router.replace("/dashboard");
    } catch {
      setErrorMsg("Network error during registration");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      variants={glassReveal}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-md px-4 py-12 sm:py-16"
    >
      <LiquidGlassCard padding="lg" className="space-y-6">
        <div className="text-center space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-400">
            <Sparkles className="w-3 h-3" />
            Get Started
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Create your account
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Start planning and collaborating in under a minute
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-500 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <LiquidGlassInput
            label="Full Name"
            placeholder="Alex Rivera"
            leftIcon={<User className="w-4 h-4" />}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <LiquidGlassInput
            label="Email"
            type="email"
            placeholder="alex@company.com"
            leftIcon={<Mail className="w-4 h-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <LiquidGlassInput
            label="Password"
            type="password"
            placeholder="Min 8 chars, upper, lower & number"
            leftIcon={<Lock className="w-4 h-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <LiquidGlassInput
            label="Confirm Password"
            type="password"
            placeholder="Repeat your password"
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <LiquidGlassButton type="submit" loading={loading} className="w-full">
            Create Account
            <ArrowRight className="w-4 h-4 ml-1" />
          </LiquidGlassButton>
        </form>

        {googleEnabled && (
          <a href="/api/auth/google" className="block">
            <LiquidGlassButton variant="secondary" className="w-full">
              Sign up with Google
            </LiquidGlassButton>
          </a>
        )}

        <p className="text-center text-xs text-slate-500 dark:text-slate-300">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="font-semibold text-violet-500 dark:text-violet-300 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </LiquidGlassCard>
    </motion.div>
  );
}
