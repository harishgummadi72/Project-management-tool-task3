"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LiquidGlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}

const variantStyles = {
  primary:
    "bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-600 text-white border border-white/25 shadow-[0_10px_28px_-8px_rgba(14,165,233,0.6),inset_0_1px_0_0_rgba(255,255,255,0.42)] hover:brightness-110 hover:shadow-[0_14px_34px_-8px_rgba(59,130,246,0.7)]",
  secondary:
    "liquid-surface liquid-rim text-slate-900 dark:text-slate-100 hover:brightness-105 hover:border-cyan-400/40",
  outline:
    "border border-slate-300/70 dark:border-white/15 bg-white/[0.03] text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/[0.07]",
  ghost:
    "bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-900/6 dark:hover:bg-white/[0.08] border border-transparent",
  danger:
    "bg-gradient-to-r from-rose-500 to-orange-500 text-white border border-white/20 shadow-[0_10px_24px_-8px_rgba(244,63,94,0.55),inset_0_1px_0_0_rgba(255,255,255,0.3)] hover:brightness-110",
};

const sizeStyles = {
  xs: "h-7 px-2.5 text-xs rounded-lg gap-1.5",
  sm: "h-9 px-3.5 text-xs sm:text-sm rounded-xl gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-base rounded-2xl gap-2.5",
};

export const LiquidGlassButton = React.forwardRef<
  HTMLButtonElement,
  LiquidGlassButtonProps
>(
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
          "relative inline-flex items-center justify-center font-medium transition-all duration-150 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none whitespace-nowrap",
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
LiquidGlassButton.displayName = "LiquidGlassButton";
