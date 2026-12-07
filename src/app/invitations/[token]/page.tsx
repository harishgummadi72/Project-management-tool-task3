"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Mail, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";

export default function InvitationPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { setActiveWorkspaceId } = useAppStore();
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, error } = useQuery<{
    invitation: {
      id: string;
      email: string;
      role: string;
      status: string;
      workspace: { id: string; name: string; description: string | null };
      invitedBy: { name: string; email: string };
    };
  }>({
    queryKey: ["invitation", token],
    queryFn: async () => {
      const res = await fetch(`/api/invitations/${token}`);
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Invitation unavailable");
      }
      return res.json();
    },
  });

  async function respond(action: "accept" | "reject") {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/invitations/${token}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Unable to process invitation");
        return;
      }
      if (action === "accept") {
        toast.success("Invitation accepted!");
        if (d.workspaceId) setActiveWorkspaceId(d.workspaceId);
        router.push(`/workspaces/${d.workspaceId}`);
      } else {
        toast.info("Invitation declined");
        router.push("/dashboard");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <GlassCard padding="lg" className="text-center space-y-5">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading invitation...</p>
        ) : error ? (
          <>
            <XCircle className="w-10 h-10 text-red-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Invitation Unavailable
            </h1>
            <p className="text-sm text-slate-500">
              {error instanceof Error ? error.message : "Invalid invitation"}
            </p>
            <Link href="/dashboard" className="inline-block">
              <GlassButton variant="secondary">Go to Dashboard</GlassButton>
            </Link>
          </>
        ) : data?.invitation ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center mx-auto">
              <Mail className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Join {data.invitation.workspace.name}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>{data.invitation.invitedBy.name}</strong> invited{" "}
                <strong>{data.invitation.email}</strong> as{" "}
                <strong className="text-indigo-500">{data.invitation.role}</strong>.
              </p>
            </div>
            {data.invitation.status === "PENDING" ? (
              <div className="flex gap-3 pt-2">
                <GlassButton
                  variant="secondary"
                  className="flex-1"
                  loading={submitting}
                  onClick={() => respond("reject")}
                >
                  Decline
                </GlassButton>
                <GlassButton
                  className="flex-1"
                  loading={submitting}
                  onClick={() => respond("accept")}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Accept Invite
                </GlassButton>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Status: {data.invitation.status}
              </p>
            )}
          </>
        ) : null}
      </GlassCard>
    </div>
  );
}
