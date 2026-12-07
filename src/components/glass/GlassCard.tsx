"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "subtle" | "highlight";
  hoverable?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingMap = {
  none: "",
  sm: "p-3.5",
  md: "p-5",
  lg: "p-6 sm:p-7",
};

export function GlassCard({
  children,
  className,
  variant = "default",
  hoverable = false,
  padding = "md",
  ...props
}: GlassCardProps) {
  const variantClasses = {
    default: "glass-surface",
    subtle:
      "bg-white/40 dark:bg-slate-900/35 border border-slate-900/8 dark:border-white/8 backdrop-blur-md",
    highlight:
      "glass-surface ring-1 ring-indigo-500/25 dark:ring-indigo-400/25 bg-gradient-to-br from-indigo-500/[0.08] via-transparent to-violet-500/[0.08]",
  };

  if (hoverable) {
    return (
      <motion.div
        whileHover={{ y: -2, transition: { type: "spring", stiffness: 380, damping: 26 } }}
        className={cn(
          "rounded-2xl transition-colors duration-200",
          variantClasses[variant],
          paddingMap[padding],
          className
        )}
        {...(props as HTMLMotionProps<"div">)}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl transition-colors duration-200",
        variantClasses[variant],
        paddingMap[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
