"use client";

import React from "react";
import { cn, getInitials } from "@/lib/utils";

interface GlassAvatarProps {
  name: string;
  image?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-7 h-7 text-[11px]",
  md: "w-9 h-9 text-xs",
  lg: "w-11 h-11 text-sm",
  xl: "w-14 h-14 text-base",
};

const gradients = [
  "from-indigo-500 to-violet-600",
  "from-blue-500 to-indigo-600",
  "from-violet-500 to-fuchsia-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
];

function pickGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return gradients[Math.abs(hash) % gradients.length];
}

export function GlassAvatar({
  name,
  image,
  size = "md",
  className,
}: GlassAvatarProps) {
  if (image) {
    return (
      <img
        src={image}
        alt={name}
        className={cn(
          "rounded-full object-cover ring-2 ring-white/40 dark:ring-slate-900/80 shrink-0",
          sizeClasses[size],
          className
        )}
      />
    );
  }

  return (
    <div
      title={name}
      className={cn(
        "rounded-full bg-gradient-to-br flex items-center justify-center font-semibold text-white ring-2 ring-white/40 dark:ring-slate-900/70 shadow-sm shrink-0 select-none",
        pickGradient(name),
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name) || "?"}
    </div>
  );
}

export function GlassAvatarGroup({
  users,
  max = 3,
  size = "xs",
}: {
  users: { id: string; name: string; image?: string | null }[];
  max?: number;
  size?: "xs" | "sm" | "md";
}) {
  const visible = users.slice(0, max);
  const overflow = users.length - max;

  return (
    <div className="flex items-center -space-x-1.5">
      {visible.map((u) => (
        <GlassAvatar key={u.id} name={u.name} image={u.image} size={size} />
      ))}
      {overflow > 0 && (
        <div
          className={cn(
            "rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold ring-2 ring-white/50 dark:ring-slate-900/80",
            sizeClasses[size]
          )}
        >
          +{overflow}
        </div>
      )}
    </div>
  );
}
