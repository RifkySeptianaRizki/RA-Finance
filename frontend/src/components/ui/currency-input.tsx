import * as React from "react";
import { cn } from "@/lib/utils";
import { formatNumber, parseCurrencyInput } from "@/lib/format";

interface CurrencyInputProps {
  value: number;
  onValueChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  big?: boolean;
  autoFocus?: boolean;
  id?: string;
}

export function CurrencyInput({
  value,
  onValueChange,
  placeholder = "0",
  className,
  big,
  autoFocus,
  id,
}: CurrencyInputProps) {
  const display = value > 0 ? formatNumber(value) : "";

  return (
    <div
      className={cn(
        "flex items-center rounded-2xl border border-white/15 bg-secondary/40 transition-colors focus-within:border-primary/70 focus-within:ring-1 focus-within:ring-primary/40",
        big ? "px-4 py-3 sm:px-5 sm:py-4" : "h-11 px-3.5",
      )}
    >
      <span
        className={cn(
          "shrink-0 font-semibold leading-none text-muted-foreground",
          big ? "text-2xl sm:text-3xl font-bold" : "text-base md:text-sm",
        )}
      >
        Rp
      </span>
      <input
        id={id}
        inputMode="numeric"
        autoFocus={autoFocus}
        value={display}
        onChange={(e) => onValueChange(parseCurrencyInput(e.target.value))}
        placeholder={placeholder}
        className={cn(
          "w-full bg-transparent tabular-nums leading-none text-foreground outline-none placeholder:text-muted-foreground/60",
          big
            ? "ml-2 text-2xl sm:text-3xl font-bold"
            : "ml-1.5 text-base md:text-sm",
          className,
        )}
      />
    </div>
  );
}
