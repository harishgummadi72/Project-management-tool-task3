"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}

const variantStyles = {
  primary:
    "bg-gradient-to-r from-indigo-500 via-indigo-500 to-violet-600 text-white shadow-[0_8px_24px_-6px_rgba(99,102,241,0.55),inset_0_1px_0_0_rgba(255,255,255,0.3)] hover:from-indigo-400 hover:to-violet-500 border border-indigo-400/40",
  secondary:
    "glass-surface text-slate-900 dark:text-slate-100 hover:bg-white/85 dark:hover:bg-slate-800/70",
  outline:
    "border border-slate-300/70 dark:border-white/15 bg-transparent text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/8",
  ghost:
    "bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-900/6 dark:hover:bg-white/8 border border-transparent",
  danger:
    "bg-red-500/90 hover:bg-red-500 text-white border border-red-400/40 shadow-[0_8px_20px_-6px_rgba(239,68,68,0.45)]",
};

const sizeStyles = {
  xs: "h-7 px-2.5 text-xs rounded-lg gap-1.5",
  sm: "h-9 px-3.5 text-xs sm:text-sm rounded-xl gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-base rounded-2xl gap-2.5",
};

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      children,
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      icon,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none whitespace-nowrap",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : icon ? (
          <span className="shrink-0 flex items-center">{icon}</span>
        ) : null}
        {children}
      </button>
    );
  }
);
GlassButton.displayName = "GlassButton";
