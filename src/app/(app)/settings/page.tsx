"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Lock, Save, User } from "lucide-react";
import { toast } from "sonner";
import { useTheme, type ThemeMode } from "@/components/providers/AppProviders";
import { glassReveal, maskHeadingReveal, slideUp, staggerContainer } from "@/lib/motion";
import {
  LiquidGlassButton,
  LiquidGlassCard,
  LiquidGlassInput,
  LiquidGlassTextarea,
} from "@/components/liquid";
import { ThemeToggle } from "@/components/glass/ThemeToggle";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { theme } = useTheme();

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
  const userId = user?.id;
  const userName = user?.name;
  const userJobTitle = user?.jobTitle;
  const userBio = user?.bio;
  const userEmailNotifications = user?.emailNotifications;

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
    if (userId && userName !== undefined) {
      // Profile fields are editable drafts; refresh them when the server record changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(userName);
      setJobTitle(userJobTitle ?? "");
      setBio(userBio ?? "");
      setEmailNotifications(userEmailNotifications ?? true);
    }
  }, [userId, userName, userJobTitle, userBio, userEmailNotifications]);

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
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-3xl space-y-6"
    >
      <motion.div variants={slideUp} className="space-y-1 pt-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-500 dark:text-violet-300">
          Account & Preferences
        </p>
        <motion.h1
          variants={maskHeadingReveal}
          className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white"
        >
          Settings & Profile
        </motion.h1>
        <p className="text-sm text-slate-500 dark:text-slate-300">
          Customize your spatial glass theme, profile details, notifications, and password.
        </p>
      </motion.div>

      <motion.div variants={glassReveal}>
        <LiquidGlassCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Appearance Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Dark Obsidian, Light Mist, or System preference.
            </p>
          </div>
          <ThemeToggle />
        </LiquidGlassCard>
      </motion.div>

      <motion.div variants={glassReveal}>
        <LiquidGlassCard>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-5">
            <User className="w-4 h-4 text-violet-400" />
            Profile Information
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LiquidGlassInput
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <LiquidGlassInput
                label="Job Title"
                placeholder="Staff Engineer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
            </div>
            <LiquidGlassTextarea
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
                className="accent-violet-500"
              />
              Enable optional email notifications for task assignments and @mentions
            </label>
            <LiquidGlassButton
              type="submit"
              loading={savingProfile}
              icon={<Save className="w-4 h-4" />}
            >
              Save Profile
            </LiquidGlassButton>
          </form>
        </LiquidGlassCard>
      </motion.div>

      <motion.div variants={glassReveal}>
        <LiquidGlassCard>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-5">
            <Lock className="w-4 h-4 text-indigo-400" />
            Security & Password
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <LiquidGlassInput
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LiquidGlassInput
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <LiquidGlassInput
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <LiquidGlassButton type="submit" variant="secondary" loading={savingPw}>
              Update Password
            </LiquidGlassButton>
          </form>
        </LiquidGlassCard>
      </motion.div>
    </motion.div>
  );
}
