import React from "react";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  showText = true,
  size = "md",
}: {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const iconBox =
    size === "sm"
      ? "w-7 h-7 rounded-lg"
      : size === "lg"
      ? "w-10 h-10 rounded-2xl"
      : "w-8 h-8 rounded-xl";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "bg-gradient-to-br from-indigo-500 via-violet-500 to-indigo-700 flex items-center justify-center text-white shadow-[0_6px_20px_-4px_rgba(99,102,241,0.6),inset_0_1px_0_0_rgba(255,255,255,0.4)]",
          iconBox
        )}
      >
        <Layers className={size === "sm" ? "w-4 h-4" : "w-4.5 h-4.5"} />
      </span>
      {showText && (
        <span className="font-semibold tracking-tight text-slate-900 dark:text-white text-base">
          Project<span className="text-indigo-500 dark:text-indigo-400">Flow</span>
        </span>
      )}
    </span>
  );
}
