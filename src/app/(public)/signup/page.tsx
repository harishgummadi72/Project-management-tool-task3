"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput } from "@/components/glass/GlassInput";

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
      window.location.assign("/dashboard");
    } catch {
      setErrorMsg("Network error during registration");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-14">
      <GlassCard padding="lg" className="space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Create your account
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Start planning and collaborating in under a minute
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-red-500/12 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <GlassInput
            label="Full Name"
            placeholder="Alex Rivera"
            leftIcon={<User className="w-4 h-4" />}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <GlassInput
            label="Email"
            type="email"
            placeholder="alex@company.com"
            leftIcon={<Mail className="w-4 h-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <GlassInput
            label="Password"
            type="password"
            placeholder="Min 8 chars, upper, lower & number"
            leftIcon={<Lock className="w-4 h-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <GlassInput
            label="Confirm Password"
            type="password"
            placeholder="Repeat your password"
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <GlassButton type="submit" loading={loading} className="w-full">
            Create Account
            <ArrowRight className="w-4 h-4 ml-1" />
          </GlassButton>
        </form>

        {googleEnabled && (
          <a href="/api/auth/google" className="block">
            <GlassButton variant="secondary" className="w-full">
              Sign up with Google
            </GlassButton>
          </a>
        )}

        <p className="text-center text-xs text-slate-600 dark:text-slate-400">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
