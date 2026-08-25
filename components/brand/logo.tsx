import { cn } from "@/lib/utils";

/**
 * M-Finance wordmark + wallet glyph. Pure SVG so it scales crisply and can be
 * tinted via `currentColor`.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <div className={cn("relative shrink-0 flex items-center justify-center", className)}>
      <div className="absolute inset-0 rounded-full bg-primary/30 blur-sm animate-pulse pointer-events-none" />
      <div className="relative h-full w-full rounded-full bg-gradient-to-b from-[#d2ff4d] via-primary to-[#0f2e08] shadow-[inset_0_2px_5px_rgba(255,255,255,0.7),inset_0_-4px_8px_rgba(0,0,0,0.85),0_4px_12px_rgba(0,0,0,0.5)] border border-white/30 flex items-center justify-center overflow-hidden">
        <div className="absolute top-1 left-2 h-2.5 w-4 rounded-full bg-white/50 blur-[1px]" />
        <div className="absolute bottom-0.5 right-1 h-3 w-5 rounded-full bg-black/60 blur-[1.5px]" />
      </div>
    </div>
  );
}

export function Logo({
  className,
  showText = true,
  textClassName,
}: {
  className?: string;
  showText?: boolean;
  textClassName?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-9 w-9" />
      {showText && (
        <span
          className={cn(
            "text-xl font-extrabold tracking-tight text-foreground",
            textClassName,
          )}
        >
          M<span className="text-primary">·</span>Finance
        </span>
      )}
    </div>
  );
}
