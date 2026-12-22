import * as React from "react";
import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl bg-white/[0.06] skeleton-shimmer",
        className,
      )}
      {...props}
    />
  );
}

function SkeletonCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-3xl border border-white/[0.1] bg-[#141614]/85 bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.1)]",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton, SkeletonCard };
