"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { formatNumber, parseCurrencyInput } from "@/lib/format";

interface CurrencyInputProps {
  value: number;
  onValueChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  /** Large centered style used in the "amount" step of the add sheet. */
  big?: boolean;
  autoFocus?: boolean;
  id?: string;
}

/**
 * Rupiah amount input. Shows thousands separators as the user types and hands
 * back a clean integer via `onValueChange`.
 */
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
        "flex items-center rounded-2xl border border-input bg-secondary/40 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring",
        big ? "px-5 py-4" : "h-12 px-4",
      )}
    >
      <span
        className={cn(
          "shrink-0 font-semibold text-muted-foreground",
          big ? "text-3xl" : "text-base",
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
          "w-full bg-transparent tabular-nums text-foreground outline-none placeholder:text-muted-foreground/60",
          big ? "ml-2 text-3xl font-bold" : "ml-1.5 text-base",
          className,
        )}
      />
    </div>
  );
}
