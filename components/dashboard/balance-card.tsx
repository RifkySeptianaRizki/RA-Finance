"use client";

import * as React from "react";
import { Eye, EyeOff, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { formatIDR, formatMonthLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Compact Stacked Virtual Card tailored to website theme (Emerald & Primary Lime):
 * Fixed proportion, translucent geometric polygon facets, brand logo, mastercard circles,
 * valid thru & account metadata, and compact cashflow tiles.
 */
export function BalanceCard({
  totalBalance,
  monthIncome,
  monthExpense,
  allIncome = 0,
  allExpense = 0,
  accountCount,
}: {
  totalBalance: number;
  monthIncome: number;
  monthExpense: number;
  allIncome?: number;
  allExpense?: number;
  accountCount: number;
}) {
  const [hidden, setHidden] = React.useState(false);
  const [period, setPeriod] = React.useState<"month" | "all">("month");
  const masked = "Rp * * * * * *";

  const displayIncome = period === "month" ? monthIncome : (allIncome || monthIncome);
  const displayExpense = period === "month" ? monthExpense : (allExpense || monthExpense);
  const periodLabel = period === "month" ? "Bulan ini" : "Semua";

  return (
    <div className="relative w-full pb-2">
      {/* Background Stacked Card Layer 2 (Bottom layer peeking out) */}
      <div className="absolute bottom-0 inset-x-4 h-12 rounded-3xl bg-primary/15 border border-primary/20 shadow-md pointer-events-none" />
      <div className="absolute bottom-1 inset-x-2 h-12 rounded-3xl bg-emerald-950/40 border border-primary/10 shadow-sm pointer-events-none" />

      {/* Main Front Virtual Card */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/20 via-emerald-950/40 to-[#0c140d] p-4 sm:p-5 md:p-6 shadow-[0_16px_40px_-6px_rgba(0,0,0,0.6)] text-white backdrop-blur-xl transition-all">
        {/* Ambient Primary Light Glow */}
        <div className="absolute -top-10 -left-10 h-36 w-36 rounded-full bg-primary/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 h-36 w-36 rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        {/* Geometric Translucent Facet Overlays */}
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none opacity-30"
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
        >
          <polygon points="0,0 220,0 150,220 0,220" fill="rgba(194, 241, 60, 0.18)" />
          <polygon points="180,0 400,0 400,140 260,220" fill="rgba(255, 255, 255, 0.08)" />
          <polygon points="110,220 400,80 400,220" fill="rgba(194, 241, 60, 0.08)" />
        </svg>

        {/* Header Row: Title & Privacy Toggle */}
        <div className="relative flex items-center justify-between gap-2 z-10">
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold tracking-tight text-white/95 sm:text-base truncate block">
              Total Saldo
            </span>
          </div>

          {/* Privacy Eye Toggle */}
          <button
            onClick={() => setHidden((h) => !h)}
            aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-all hover:bg-white/20 active:scale-95 shrink-0"
          >
            {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Center Main Saldo Display */}
        <div className="relative mt-3 mb-3.5 z-10">
          <p className="text-3xl font-black tracking-tight text-white tabular-nums sm:text-4xl md:text-[2.65rem] drop-shadow-sm truncate">
            {hidden ? masked : formatIDR(totalBalance)}
          </p>
        </div>

        {/* Bottom Metadata & Liquid Glass Interactive Switch */}
        <div className="relative flex items-center justify-between pt-3.5 pb-2 border-t border-white/15 z-10 gap-2 mt-1">
          {/* Card Metadata: Valid Thru & Dompet Count */}
          <div className="flex items-center gap-4 text-white/80 shrink-0">
            <div>
              <p className="text-[8.5px] font-semibold tracking-wider uppercase text-white/45 leading-none">
                VALID THRU
              </p>
              <p className="text-[11px] font-bold tracking-wide mt-1 sm:text-xs">
                {formatMonthLabel()}
              </p>
            </div>
            <div>
              <p className="text-[8.5px] font-semibold tracking-wider uppercase text-white/45 leading-none">
                DOMPET
              </p>
              <p className="text-[11px] font-bold tracking-wide mt-1 sm:text-xs">
                {accountCount} AKUN
              </p>
            </div>
          </div>

          {/* Overlapping Circles 3D Liquid Glass Interactive Switch */}
          <button
            type="button"
            onClick={() => setPeriod((p) => (p === "month" ? "all" : "month"))}
            title={`Filter: ${period === "month" ? "Bulan Ini" : "Semua"}`}
            aria-label="Filter Arus Kas"
            className="group relative flex items-center justify-center rounded-full border border-white/25 bg-white/10 px-2.5 py-1 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_2px_10px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-primary/50 hover:bg-white/15 active:scale-95 shrink-0"
          >
            <span className="mr-1.5 text-[9.5px] font-bold tracking-wider uppercase text-white/90 drop-shadow-sm transition-colors group-hover:text-primary">
              {periodLabel}
            </span>
            <div className="relative flex items-center -space-x-1.5">
              <div
                className={cn(
                  "h-3.5 w-3.5 rounded-full bg-gradient-to-b from-white via-slate-100 to-slate-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_1px_4px_rgba(0,0,0,0.4)] transition-all duration-300",
                  period === "month"
                    ? "z-10 scale-105 ring-1 ring-white/60 shadow-[0_0_8px_rgba(255,255,255,0.4)]"
                    : "z-0 opacity-55 scale-90"
                )}
              />
              <div
                className={cn(
                  "h-3.5 w-3.5 rounded-full bg-primary shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_1px_4px_rgba(194,241,60,0.5)] transition-all duration-300",
                  period === "all"
                    ? "z-10 scale-105 ring-1 ring-primary/80 shadow-[0_0_8px_rgba(194,241,60,0.5)]"
                    : "z-0 opacity-55 scale-90"
                )}
              />
            </div>
          </button>
        </div>

        {/* Compact Cashflow Summary Pills */}
        <div className="relative mt-2.5 grid grid-cols-2 gap-2 z-10">
          <div className="flex items-center gap-2 rounded-3xl border border-primary/30 bg-primary/10 p-2.5 backdrop-blur-md transition-all">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-2xl bg-primary/20 text-primary">
              <ArrowDownLeft className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium text-primary/90 leading-none">
                Masuk
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-white tabular-nums sm:text-sm md:text-base">
                {hidden ? "Rp * * * * *" : formatIDR(displayIncome)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-3xl border border-rose-500/25 bg-rose-950/35 p-2.5 backdrop-blur-md transition-all">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium text-rose-400/80 leading-none">
                Keluar
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-white tabular-nums sm:text-sm md:text-base">
                {hidden ? "Rp * * * * *" : formatIDR(displayExpense)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
