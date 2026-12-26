import * as React from "react";
import { cn } from "@/lib/utils";

export interface LiquidGlassSurfaceProps
  extends React.HTMLAttributes<HTMLDivElement> {
  radius?: number | string;
  glassColor?: string;
  borderColor?: string;
  children?: React.ReactNode;
}

/**
 * Lightweight pure-CSS Liquid Glass surface:
 * Crisp specular rim, soft diagonal sheen, and GPU-friendly blur
 * with zero SVG displacement maps or WebGL overhead.
 */
export function LiquidGlassSurface({
  radius = 24,
  glassColor = "rgba(255, 255, 255, 0.07)",
  borderColor = "rgba(255, 255, 255, 0.22)",
  className,
  style,
  children,
  ...props
}: LiquidGlassSurfaceProps) {
  const borderRadius = typeof radius === "number" ? `${radius}px` : radius;

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden", className)}
      style={{
        borderRadius,
        border: `1px solid ${borderColor}`,
        background: `linear-gradient(155deg, rgba(255, 255, 255, 0.14) 0%, ${glassColor} 40%, rgba(12, 15, 12, 0.56) 100%)`,
        backdropFilter: "blur(14px) saturate(140%)",
        WebkitBackdropFilter: "blur(14px) saturate(140%)",
        boxShadow:
          "inset 0 1px 1px rgba(255, 255, 255, 0.34), inset 0 -1px 1px rgba(255, 255, 255, 0.10), 0 10px 26px -8px rgba(0, 0, 0, 0.55)",
        ...style,
      }}
      {...props}
    >
      {/* Static specular top rim sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
      />
      {children && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  );
}
