import * as React from "react";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function RollingDigit({
  digit,
  mounted,
  delayMs,
}: {
  digit: number;
  mounted: boolean;
  delayMs: number;
}) {
  const target = mounted ? digit : 0;
  return (
    <span
      className="relative inline-block h-[1.15em] w-[0.61em] overflow-hidden align-bottom"
      aria-hidden="true"
    >
      <span
        className="rolling-digit-track flex flex-col items-center leading-[1.15em]"
        style={{
          transform: `translate3d(0, -${target * 10}%, 0)`,
          transitionDelay: `${delayMs}ms`,
        }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="block h-[1.15em] leading-[1.15em]">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Displays a formatted IDR currency value with smooth vertical rolling digits
 * on mount/refresh/navigation and fluid transitions when amounts change.
 * Digits are keyed from the right without remounting so existing digits roll
 * seamlessly from their previous values.
 */
export function AnimatedCurrency({
  value,
  prefix = "",
  suffix = "",
  hidden = false,
  maskedText = "Rp * * * * *",
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  hidden?: boolean;
  maskedText?: string;
  className?: string;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setMounted(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, []);

  if (hidden) {
    return <span className={cn("tabular-nums", className)}>{maskedText}</span>;
  }

  const formatted = `${prefix}${formatIDR(safeValue)}${suffix}`;
  const chars = Array.from(formatted);
  let digitIdx = 0;

  return (
    <span className={cn("inline-flex items-baseline tabular-nums", className)}>
      <span className="sr-only">{formatted}</span>
      {chars.map((ch, idx) => {
        // Key from the right so digit positions stay stable across magnitude changes
        const rightPos = chars.length - 1 - idx;
        if (ch >= "0" && ch <= "9") {
          const currentDigitIdx = digitIdx++;
          return (
            <RollingDigit
              key={`d-r${rightPos}`}
              digit={Number(ch)}
              mounted={mounted}
              delayMs={Math.min(currentDigitIdx * 18, 126)}
            />
          );
        }
        return (
          <span key={`c-r${rightPos}-${ch}`} aria-hidden="true">
            {ch === " " ? "\u00a0" : ch}
          </span>
        );
      })}
    </span>
  );
}
