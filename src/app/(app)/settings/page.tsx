"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Save, User } from "lucide-react";
import { toast } from "sonner";
import { useTheme, type ThemeMode } from "@/components/providers/AppProviders";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/glass/GlassInput";
import { ThemeToggle } from "@/components/glass/ThemeToggle";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();

  const { data } = useQuery<{
    user: {
      id: string;
      name: string;
      email: string;
      jobTitle: string | null;
      bio: string | null;
      theme: ThemeMode;
      emailNotifications: boolean;
    };
  }>({
    queryKey: ["me"],
    queryFn: async () => (await fetch("/api/auth/me")).json(),
  });

  const user = data?.user;

  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [bio, setBio] = useState("");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setJobTitle(user.jobTitle ?? "");
      setBio(user.bio ?? "");
      setEmailNotifications(user.emailNotifications);
    }
  }, [user]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          jobTitle: jobTitle || null,
          bio: bio || null,
          theme,
          emailNotifications,
        }),
      });
      if (res.ok) {
        toast.success("Profile settings saved");
        queryClient.invalidateQueries({ queryKey: ["me"] });
      } else {
        const d = await res.json();
        toast.error(d.error || "Failed to save profile");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Password update failed");
        return;
      }
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Settings & Preferences
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your profile, appearance theme, notifications, and password.
        </p>
      </div>

      {/* Appearance */}
      <GlassCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Interface Theme
          </h2>
          <p className="text-xs text-slate-500">
            Choose Dark, Light, or System Liquid Glass theme.
          </p>
        </div>
        <ThemeToggle />
      </GlassCard>

      {/* Profile */}
      <GlassCard>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <User className="w-4 h-4 text-indigo-500" />
          Profile Information
        </h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <GlassInput
              label="Job Title"
              placeholder="Staff Engineer"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </div>
          <GlassTextarea
            label="Bio"
            placeholder="Tell your team a bit about your role..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="accent-indigo-500"
            />
            Enable optional email notifications for task assignments and @mentions
          </label>
          <GlassButton
            type="submit"
            loading={savingProfile}
            icon={<Save className="w-4 h-4" />}
          >
            Save Profile
          </GlassButton>
        </form>
      </GlassCard>

      {/* Password */}
      <GlassCard>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Lock className="w-4 h-4 text-violet-500" />
          Change Password
        </h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <GlassInput
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <GlassInput
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <GlassButton type="submit" variant="secondary" loading={savingPw}>
            Update Password
          </GlassButton>
        </form>
      </GlassCard>
    </div>
  );
}
