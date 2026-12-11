"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

export interface LiquidGlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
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

export function LiquidGlassCard({
  children,
  className,
  variant = "default",
  hoverable = false,
  padding = "md",
  ...props
}: LiquidGlassCardProps) {
  const variantClasses = {
    default: "liquid-surface liquid-rim",
    subtle: "liquid-recessed",
    highlight:
      "liquid-chrome liquid-rim ring-1 ring-cyan-400/30 bg-gradient-to-br from-cyan-500/[0.09] via-blue-500/[0.05] to-rose-500/[0.08]",
  };

  const baseClass = cn(
    "rounded-[22px] transition-all duration-200 overflow-hidden",
    variantClasses[variant],
    paddingMap[padding],
    hoverable && "hover:border-violet-400/35 hover:shadow-[0_20px_44px_-16px_rgba(139,92,246,0.28)]",
    className
  );

  if (hoverable) {
    return (
      <motion.div
        whileHover={{
          y: -2.5,
          scale: 1.004,
          transition: { type: "spring", stiffness: 400, damping: 28 },
        }}
        whileTap={{ scale: 0.996 }}
        className={baseClass}
        {...(props as HTMLMotionProps<"div">)}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={baseClass} {...props}>
      {children}
    </div>
  );
}
