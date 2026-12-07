"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: "none" | "lg" | "xl" | "2xl" | "3xl";
}

const roundedMap = {
  none: "rounded-none",
  lg: "rounded-xl",
  xl: "rounded-2xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
};

export function GlassPanel({
  children,
  className,
  rounded = "2xl",
  ...props
}: GlassPanelProps) {
  return (
    <div
      className={cn("glass-panel", roundedMap[rounded], className)}
      {...props}
    >
      {children}
    </div>
  );
}
