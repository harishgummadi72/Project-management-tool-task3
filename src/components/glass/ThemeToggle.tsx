"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  const options: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: "light", label: "Light", icon: <Sun className="w-3.5 h-3.5" /> },
    { value: "dark", label: "Dark", icon: <Moon className="w-3.5 h-3.5" /> },
    { value: "system", label: "System", icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  if (compact) {
    const nextMap: Record<ThemeMode, ThemeMode> = {
      dark: "light",
      light: "system",
      system: "dark",
    };
    const active = options.find((o) => o.value === theme) ?? options[1];
    return (
      <button
        type="button"
        onClick={() => setTheme(nextMap[theme])}
        title={`Theme: ${active.label} (click to switch)`}
        aria-label={`Theme: ${active.label}`}
        className="w-9 h-9 rounded-xl glass-surface flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-indigo-500 transition-colors cursor-pointer"
      >
        {active.icon}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl glass-surface">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => setTheme(opt.value)}
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
            theme === opt.value
              ? "bg-indigo-500 text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5"
          )}
        >
          {opt.icon}
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}
