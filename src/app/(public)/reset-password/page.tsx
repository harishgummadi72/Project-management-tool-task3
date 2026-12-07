"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput } from "@/components/glass/GlassInput";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      toast.error("Missing reset token");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Password reset failed");
        return;
      }
      toast.success("Password updated. Please sign in.");
      router.push("/signin");
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <GlassCard padding="lg" className="space-y-5">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Set a new password
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choose a strong password to protect your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <GlassInput
            label="New Password"
            type="password"
            placeholder="Min 8 chars, upper, lower & number"
            leftIcon={<Lock className="w-4 h-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <GlassInput
            label="Confirm New Password"
            type="password"
            placeholder="Repeat your new password"
            leftIcon={<Lock className="w-4 h-4" />}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          <GlassButton type="submit" loading={loading} className="w-full">
            Update Password
          </GlassButton>
        </form>

        <p className="text-center text-xs text-slate-600 dark:text-slate-400">
          <Link href="/signin" className="text-indigo-500 hover:underline">
            Return to Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
