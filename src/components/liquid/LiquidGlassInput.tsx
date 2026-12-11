"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface BaseFieldProps {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

interface LiquidGlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const LiquidGlassInput = React.forwardRef<
  HTMLInputElement,
  LiquidGlassInputProps
>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightSlot,
      className,
      containerClassName,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    return (
      <div className={cn("flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 text-slate-400 pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "liquid-input w-full h-10 rounded-xl px-3.5 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all",
              leftIcon && "pl-9",
              rightSlot && "pr-10",
              error && "border-red-500/70 focus:border-red-500",
              className
            )}
            {...props}
          />
          {rightSlot && (
            <span className="absolute right-2.5 flex items-center">
              {rightSlot}
            </span>
          )}
        </div>
        {error ? (
          <p className="text-xs text-red-500 dark:text-red-400">{error}</p>
        ) : hint ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
        ) : null}
      </div>
    );
  }
);
LiquidGlassInput.displayName = "LiquidGlassInput";

interface LiquidGlassTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export const LiquidGlassTextarea = React.forwardRef<
  HTMLTextAreaElement,
  LiquidGlassTextareaProps
>(({ label, error, hint, className, containerClassName, id, ...props }, ref) => {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        className={cn(
          "liquid-input w-full rounded-xl p-3 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all min-h-[92px] resize-y",
          error && "border-red-500/70",
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-red-500 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
});
LiquidGlassTextarea.displayName = "LiquidGlassTextarea";

interface LiquidGlassSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {}

export const LiquidGlassSelect = React.forwardRef<
  HTMLSelectElement,
  LiquidGlassSelectProps
>(({ label, error, hint, className, containerClassName, children, id, ...props }, ref) => {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        className={cn(
          "liquid-input w-full h-10 rounded-xl px-3 text-sm transition-all cursor-pointer",
          error && "border-red-500/70",
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-xs text-red-500 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
});
LiquidGlassSelect.displayName = "LiquidGlassSelect";
