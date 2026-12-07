"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput } from "@/components/glass/GlassInput";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Request failed");
        return;
      }
      setMessage(data.message);
      if (data.resetPreviewUrl) {
        setPreviewUrl(data.resetPreviewUrl);
      }
      toast.success("Password reset instructions generated");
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
            Forgot your password?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enter your account email and we&apos;ll send you a reset link.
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
          <GlassButton type="submit" loading={loading} className="w-full">
            Send Reset Link
          </GlassButton>
        </form>

        {message && (
          <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/25 p-3.5 text-xs text-emerald-700 dark:text-emerald-300 space-y-2">
            <p>{message}</p>
            {previewUrl && (
              <a
                href={previewUrl}
                className="inline-block font-semibold underline break-all"
              >
                Dev Reset Link: Open Reset Page
              </a>
            )}
          </div>
        )}

        <p className="text-center text-xs text-slate-600 dark:text-slate-400">
          Remembered it?{" "}
          <Link
            href="/signin"
            className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
          >
            Back to Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
