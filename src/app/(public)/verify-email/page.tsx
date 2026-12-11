"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorText, setErrorText] = useState("");
  const displayStatus = token ? status : "error";
  const displayErrorText = token ? errorText : "Verification token is missing.";

  useEffect(() => {
    if (!token) return;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (res.ok) {
          setStatus("success");
        } else {
          const d = await res.json();
          setStatus("error");
          setErrorText(d.error || "Verification failed");
        }
      })
      .catch(() => {
        setStatus("error");
        setErrorText("Network error");
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <GlassCard padding="lg" className="text-center space-y-4">
        {displayStatus === "loading" && (
          <>
            <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mx-auto" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
              Verifying your email...
            </h1>
          </>
        )}
        {displayStatus === "success" && (
          <>
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Email verified
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Your account email is now confirmed.
            </p>
            <Link href="/dashboard" className="inline-block">
              <GlassButton>Go to Dashboard</GlassButton>
            </Link>
          </>
        )}
        {displayStatus === "error" && (
          <>
            <XCircle className="w-12 h-12 text-red-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Verification unsuccessful
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {displayErrorText}
            </p>
            <Link href="/signin" className="inline-block">
              <GlassButton variant="secondary">Back to Sign in</GlassButton>
            </Link>
          </>
        )}
      </GlassCard>
    </div>
  );
}
