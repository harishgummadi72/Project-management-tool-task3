"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type GlassElevation = "recessed" | "surface" | "chrome" | "overlay";

interface LiquidGlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: GlassElevation;
  specular?: boolean;
  rounded?: "none" | "lg" | "xl" | "2xl" | "3xl" | "full";
}

const elevationClass: Record<GlassElevation, string> = {
  recessed: "liquid-recessed",
  surface: "liquid-surface",
  chrome: "liquid-chrome",
  overlay: "liquid-overlay",
};

const roundedClass = {
  none: "rounded-none",
  lg: "rounded-xl",
  xl: "rounded-2xl",
  "2xl": "rounded-[22px]",
  "3xl": "rounded-[28px]",
  full: "rounded-full",
};

export function LiquidGlassSurface({
  children,
  className,
  elevation = "surface",
  specular = true,
  rounded = "2xl",
  ...props
}: LiquidGlassSurfaceProps) {
  return (
    <div
      className={cn(
        elevationClass[elevation],
        roundedClass[rounded],
        specular && elevation !== "recessed" && "liquid-rim",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
