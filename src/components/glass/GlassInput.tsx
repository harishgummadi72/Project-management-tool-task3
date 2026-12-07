"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface BaseFieldProps {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

interface GlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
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
    const inputId = id || React.useId();
    return (
      <div className={cn("flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-semibold tracking-wide text-slate-800 dark:text-slate-100"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "glass-input w-full h-10 rounded-xl px-3.5 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all",
              leftIcon && "pl-9",
              rightSlot && "pr-10",
              error && "border-red-500/70 focus:border-red-500",
              className
            )}
            {...props}
          />
          {rightSlot && (
            <span className="absolute right-2.5 flex items-center">{rightSlot}</span>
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
GlassInput.displayName = "GlassInput";

interface GlassTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export const GlassTextarea = React.forwardRef<
  HTMLTextAreaElement,
  GlassTextareaProps
>(({ label, error, hint, className, containerClassName, id, ...props }, ref) => {
  const inputId = id || React.useId();
  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium tracking-wide text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        className={cn(
          "glass-input w-full rounded-xl p-3 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all min-h-[88px] resize-y",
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
GlassTextarea.displayName = "GlassTextarea";

interface GlassSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {}

export const GlassSelect = React.forwardRef<HTMLSelectElement, GlassSelectProps>(
  ({ label, error, hint, className, containerClassName, children, id, ...props }, ref) => {
    const inputId = id || React.useId();
    return (
      <div className={cn("flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-semibold tracking-wide text-slate-800 dark:text-slate-100"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={inputId}
          className={cn(
            "glass-input w-full h-10 rounded-xl px-3 text-sm transition-all cursor-pointer",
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
  }
);
GlassSelect.displayName = "GlassSelect";
