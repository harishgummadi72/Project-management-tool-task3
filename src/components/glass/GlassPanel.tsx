import React from "react";
import { LiquidGlassSurface } from "@/components/liquid/LiquidGlassSurface";

export function GlassPanel({
  children,
  className,
  rounded = "2xl",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  rounded?: "none" | "lg" | "xl" | "2xl" | "3xl";
}) {
  return (
    <LiquidGlassSurface
      elevation="chrome"
      rounded={rounded}
      className={className}
      {...props}
    >
      {children}
    </LiquidGlassSurface>
  );
}
