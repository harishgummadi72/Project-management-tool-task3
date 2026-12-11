"use client";

import React from "react";
import Image from "next/image";
import { cn, getInitials } from "@/lib/utils";

interface LiquidGlassAvatarProps {
  name: string;
  image?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  online?: boolean;
  className?: string;
}

const sizeClasses = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-7 h-7 text-[11px]",
  md: "w-9 h-9 text-xs",
  lg: "w-11 h-11 text-sm",
  xl: "w-14 h-14 text-base",
};

const sizePixels = { xs: 24, sm: 28, md: 36, lg: 44, xl: 56 };

const gradients = [
  "from-violet-500 to-indigo-600",
  "from-indigo-500 to-sky-600",
  "from-fuchsia-500 to-violet-600",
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

export function LiquidGlassAvatar({
  name,
  image,
  size = "md",
  online = false,
  className,
}: LiquidGlassAvatarProps) {
  return (
    <span className="relative inline-flex shrink-0">
      {image ? (
        <Image
          src={image}
          alt={name}
          width={sizePixels[size]}
          height={sizePixels[size]}
          unoptimized
          className={cn(
            "rounded-full object-cover ring-1 ring-white/25 shadow-md",
            sizeClasses[size],
            className
          )}
        />
      ) : (
        <span
          title={name}
          className={cn(
            "rounded-full bg-gradient-to-br flex items-center justify-center font-semibold text-white ring-1 ring-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] select-none",
            pickGradient(name),
            sizeClasses[size],
            className
          )}
        >
          {getInitials(name) || "?"}
        </span>
      )}
      {online && (
        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#191b25]" />
      )}
    </span>
  );
}

export function LiquidGlassAvatarGroup({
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
    <div className="flex items-center -space-x-2">
      {visible.map((u) => (
        <LiquidGlassAvatar key={u.id} name={u.name} image={u.image} size={size} />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            "rounded-full bg-slate-800/90 text-slate-200 flex items-center justify-center font-semibold ring-1 ring-white/20",
            sizeClasses[size]
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
