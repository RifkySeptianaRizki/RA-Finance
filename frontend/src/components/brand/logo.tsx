import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative shrink-0 flex items-center justify-center overflow-hidden rounded-2xl",
        className,
      )}
    >
      <img
        src="/ra-logo.webp"
        alt="RA Finance"
        width={512}
        height={512}
        decoding="async"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </div>
  );
}

export function Logo({
  className,
  markClassName,
  showText = true,
  textClassName,
}: {
  className?: string;
  markClassName?: string;
  showText?: boolean;
  textClassName?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <LogoMark className={cn("h-7 w-7", markClassName)} />
      {showText && (
        <span
          className={cn(
            "font-brand text-base tracking-wide text-[#C2F13C]",
            textClassName,
          )}
        >
          Finance
        </span>
      )}
    </div>
  );
}
