"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Mail, Save, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { GlassAvatar } from "@/components/glass/GlassAvatar";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/GlassInput";

interface WorkspaceDetail {
  id: string;
  name: string;
  description: string | null;
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
  members: {
    id: string;
    role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
    user: {
      id: string;
      name: string;
      email: string;
      image: string | null;
      jobTitle: string | null;
    };
  }[];
  invitations: {
    id: string;
    email: string;
    role: string;
    createdAt: string;
  }[];
}

export default function WorkspaceDetailPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [lastInviteLink, setLastInviteLink] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ workspace: WorkspaceDetail }>({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}`);
      if (!res.ok) throw new Error("Failed to load workspace");
      return res.json();
    },
  });

  const ws = data?.workspace;
  const canManage = ws?.role === "OWNER" || ws?.role === "ADMIN";
  const workspaceName = ws?.name;
  const workspaceDescription = ws?.description;

  useEffect(() => {
    if (workspaceName !== undefined) {
      // Workspace settings are local drafts refreshed when the server record changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(workspaceName);
      setDescription(workspaceDescription ?? "");
    }
  }, [ws?.id, workspaceName, workspaceDescription]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Update failed");
        return;
      }
      toast.success("Workspace updated");
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    } finally {
      setSaving(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Failed to send invitation");
        return;
      }
      toast.success(`Invitation sent to ${inviteEmail}`);
      setInviteEmail("");
      setLastInviteLink(d.inviteUrl ?? null);
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    } finally {
      setInviting(false);
    }
  }

  async function updateMemberRole(memberId: string, role: string) {
    const res = await fetch(`/api/workspaces/${workspaceId}/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success("Member role updated");
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    } else {
      toast.error(d.error || "Role update failed");
    }
  }

  async function removeMember(memberId: string) {
    const res = await fetch(`/api/workspaces/${workspaceId}/members/${memberId}`, {
      method: "DELETE",
    });
    const d = await res.json();
    if (res.ok) {
      toast.success("Member removed");
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    } else {
      toast.error(d.error || "Failed to remove member");
    }
  }

  async function deleteWorkspace() {
    if (!confirm("Delete this workspace and all its projects permanently?")) return;
    const res = await fetch(`/api/workspaces/${workspaceId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Workspace deleted");
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      router.push("/workspaces");
    }
  }

  if (isLoading || !ws) {
    return (
      <GlassCard className="p-8 text-center text-sm text-slate-500">
        Loading workspace...
      </GlassCard>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {ws.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Your role: <strong className="text-indigo-500">{ws.role}</strong>
          </p>
        </div>
        {ws.role === "OWNER" && (
          <GlassButton
            variant="danger"
            size="sm"
            onClick={deleteWorkspace}
            icon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Delete Workspace
          </GlassButton>
        )}
      </div>

      {/* Settings */}
      <GlassCard>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          Workspace Settings
        </h2>
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <GlassInput
            label="Workspace Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!canManage}
            required
          />
          <GlassTextarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!canManage}
          />
          {canManage && (
            <GlassButton
              type="submit"
              loading={saving}
              icon={<Save className="w-4 h-4" />}
            >
              Save Changes
            </GlassButton>
          )}
        </form>
      </GlassCard>

      {/* Invite Teammate */}
      {canManage && (
        <GlassCard className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-indigo-500" />
            Invite Team Member
          </h2>
          <form onSubmit={handleInvite} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <GlassInput
              label="Teammate Email"
              type="email"
              placeholder="teammate@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              containerClassName="sm:col-span-2"
              required
            />
            <GlassSelect
              label="Role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              <option value="ADMIN" className="bg-slate-900 text-white">Admin</option>
              <option value="MEMBER" className="bg-slate-900 text-white">Member</option>
              <option value="VIEWER" className="bg-slate-900 text-white">Viewer</option>
            </GlassSelect>
            <GlassButton
              type="submit"
              loading={inviting}
              icon={<Mail className="w-4 h-4" />}
            >
              Send Invite
            </GlassButton>
          </form>

          {lastInviteLink && (
            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-indigo-700 dark:text-indigo-200">
                Invite link: {lastInviteLink}
              </span>
              <GlassButton
                size="xs"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard.writeText(lastInviteLink);
                  toast.success("Invite link copied");
                }}
                icon={<Copy className="w-3 h-3" />}
              >
                Copy
              </GlassButton>
            </div>
          )}
        </GlassCard>
      )}

      {/* Members List */}
      <GlassCard padding="none">
        <div className="p-5 border-b border-slate-900/8 dark:border-white/10">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Workspace Members ({ws.members.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-900/6 dark:divide-white/8">
          {ws.members.map((m) => (
            <div
              key={m.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <GlassAvatar name={m.user.name} image={m.user.image} size="md" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {m.user.name}
                  </p>
                  <p className="text-xs text-slate-500">{m.user.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {canManage ? (
                  <GlassSelect
                    value={m.role}
                    onChange={(e) => updateMemberRole(m.id, e.target.value)}
                    className="h-8 text-xs"
                  >
                    {ws.role === "OWNER" && (
                      <option value="OWNER" className="bg-slate-900 text-white">Owner</option>
                    )}
                    <option value="ADMIN" className="bg-slate-900 text-white">Admin</option>
                    <option value="MEMBER" className="bg-slate-900 text-white">Member</option>
                    <option value="VIEWER" className="bg-slate-900 text-white">Viewer</option>
                  </GlassSelect>
                ) : (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-lg glass-surface">
                    {m.role}
                  </span>
                )}
                {canManage && m.role !== "OWNER" && (
                  <GlassButton
                    size="xs"
                    variant="ghost"
                    onClick={() => removeMember(m.id)}
                    className="text-red-500"
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Remove
                  </GlassButton>
                )}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Pending Invitations */}
      {ws.invitations.length > 0 && (
        <GlassCard>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Pending Invitations ({ws.invitations.length})
          </h2>
          <div className="space-y-2">
            {ws.invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between text-xs p-2.5 rounded-xl glass-surface"
              >
                <span className="text-slate-800 dark:text-slate-200">
                  {inv.email}
                </span>
                <span className="text-indigo-500 font-semibold">{inv.role}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
