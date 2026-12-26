import * as React from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Info,
} from "lucide-react";
import { formatIDR, formatPeriodShort } from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { LiquidGlassSurface } from "@/components/ui/liquid-glass-surface";
import { cn } from "@/lib/utils";

const UNALLOCATED_TOOLTIP =
  "Total saldo dikurangi sisa anggaran (kost, makan, cicilan) yang belum terpakai bulan ini.";

const POCKET_OUTER_PATH =
  "M 0 13 Q 0 0 7 0 L 14 0 C 25 0, 31 15, 50 15 C 69 15, 75 0, 86 0 L 93 0 Q 100 0 100 13 L 100 87 Q 100 100 93 100 L 7 100 Q 0 100 0 87 Z";

const POCKET_STITCH_PATH =
  "M 1.4 14 Q 1.4 2.8 7.5 2.8 L 14 2.8 C 24.5 2.8, 30.5 17.8, 50 17.8 C 69.5 17.8, 75.5 2.8, 86 2.8 L 92.5 2.8 Q 98.6 2.8 98.6 14 L 98.6 86 Q 98.6 97.2 92.5 97.2 L 7.5 97.2 Q 1.4 97.2 1.4 86 Z";

const POCKET_CLIP_PATH =
  "M 0 0.13 Q 0 0 0.07 0 L 0.14 0 C 0.25 0, 0.31 0.15, 0.50 0.15 C 0.69 0.15, 0.75 0, 0.86 0 L 0.93 0 Q 1 0 1 0.13 L 1 0.87 Q 1 1 0.93 1 L 0.07 1 Q 0 1 0 0.87 Z";

const HIDE_BALANCE_KEY = "mfinance_hide_balance";

export function BalanceCard({
  totalBalance,
  monthIncome,
  monthExpense,
  allIncome = 0,
  allExpense = 0,
  accountCount,
  cycleStartDay = 1,
  periodStart,
  periodEnd,
  unallocatedBalance,
  remainingBudgets = 0,
  hasBudgets = false,
}: {
  totalBalance: number;
  monthIncome: number;
  monthExpense: number;
  allIncome?: number;
  allExpense?: number;
  accountCount: number;
  cycleStartDay?: number;
  periodStart?: string;
  periodEnd?: string;
  unallocatedBalance?: number;
  remainingBudgets?: number;
  hasBudgets?: boolean;
}) {
  const [hidden, setHidden] = React.useState<boolean>(() => {
    try {
      return window.localStorage.getItem(HIDE_BALANCE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggleHidden = React.useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(HIDE_BALANCE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors in private mode
      }
      return next;
    });
  }, []);
  const [period, setPeriod] = React.useState<"month" | "all">("month");
  const [showUnallocatedInfo, setShowUnallocatedInfo] = React.useState(false);
  const rawId = React.useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `pocket-clip-${safeId}`;
  const rimGradId = `pocket-rim-${safeId}`;

  const masked = "Rp * * * * * *";
  const isUnallocatedDeficit =
    unallocatedBalance !== undefined && unallocatedBalance < 0;

  const displayIncome =
    period === "month" ? monthIncome : allIncome || monthIncome;
  const displayExpense =
    period === "month" ? monthExpense : allExpense || monthExpense;
  const monthToggleLabel = cycleStartDay > 1 ? "Periode ini" : "Bulan ini";
  const periodLabel = period === "month" ? monthToggleLabel : "Semua";
  const periodRangeText = formatPeriodShort(
    periodStart,
    periodEnd,
    cycleStartDay,
  );

  return (
    <div className="relative w-full min-w-0">
      {/* Hidden SVG clipPath definition for the smooth sweeping wallet-pocket lip */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none absolute"
      >
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={POCKET_CLIP_PATH} />
          </clipPath>
        </defs>
      </svg>

      {/* WALLET ASSEMBLY: Lime Card sticking out of the top of the Dark Glass Sleeve */}
      <div className="relative">
        {/* LAYER 1: Peeking Bright Lime Card */}
        <div className="relative z-0 mx-3.5 sm:mx-4 overflow-hidden rounded-t-[22px] border border-white/50 bg-[#D1FE17] px-4 pt-3.5 pb-16 sm:px-5 sm:pt-4 sm:pb-[72px] text-[#0b1306] shadow-[0_12px_32px_-6px_rgba(209,254,23,0.45),inset_0_1px_1px_rgba(255,255,255,0.85)]">
          {/* Subtle light sheen without darkening the exact #D1FE17 hue */}
          <div className="pointer-events-none absolute -top-6 right-12 h-24 w-32 rounded-full bg-white/30 blur-xl" />
          <svg
            aria-hidden="true"
            viewBox="0 0 400 130"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
          >
            <path
              d="M 155 0 C 215 62, 290 95, 400 72 L 400 130 L 115 130 Z"
              fill="rgba(255,255,255,0.25)"
            />
          </svg>

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              {unallocatedBalance !== undefined ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-[#0b1306]/75 leading-none">
                      Sisa Uang Bebas
                    </span>
                    {isUnallocatedDeficit && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white leading-none">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        Defisit
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowUnallocatedInfo((v) => !v)}
                      title={UNALLOCATED_TOOLTIP}
                      aria-label="Keterangan Sisa Uang Bebas"
                      aria-expanded={showUnallocatedInfo}
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-black/10 text-[#0b1306]/75 transition-colors hover:bg-black/20"
                    >
                      <Info className="h-2.5 w-2.5" />
                    </button>
                  </div>
                  <p
                    className={cn(
                      "mt-1.5 text-lg sm:text-xl font-black tracking-tight tabular-nums leading-none truncate",
                      isUnallocatedDeficit
                        ? "text-rose-950"
                        : "text-[#0b1306]/95",
                    )}
                  >
                    <AnimatedCurrency
                      value={unallocatedBalance}
                      hidden={hidden}
                      maskedText="Rp * * * * *"
                    />
                  </p>
                </>
              ) : (
                <>
                  <span className="text-[11px] sm:text-xs font-semibold text-[#0b1306]/75 leading-none">
                    Dompet Aktif
                  </span>
                  <p className="mt-1.5 text-sm sm:text-base font-extrabold tracking-tight text-[#0b1306]/90 leading-none">
                    {accountCount} Akun · {periodRangeText}
                  </p>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="text-right">
                <p className="text-xs sm:text-sm font-black tracking-wide uppercase text-[#091105] leading-none">
                  RA·FINANCE
                </p>
                <p className="mt-1 text-[10px] font-bold text-[#091105]/65 leading-none">
                  {accountCount} AKUN · {periodRangeText}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleHidden}
                aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-black/15 bg-black/10 text-[#091105] transition-all hover:bg-black/20 active:scale-95 shrink-0"
              >
                {hidden ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* LAYER 2: Curved Black Outer Frame + Inner Liquid-Glass Pocket (both share the exact U-dip curve) */}
        <div className="relative z-10 -mt-10 sm:-mt-11 drop-shadow-[0_-6px_16px_rgba(0,0,0,0.5)]">
          <div
            className="relative overflow-hidden p-1.5 sm:p-2"
            style={{ clipPath: `url(#${clipId})` }}
          >
            {/* Black outer bezel matching the exact curved U-dip shape */}
            <div className="pointer-events-none absolute inset-0 bg-[#0b0f08]/95 backdrop-blur-xl" />
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d={POCKET_OUTER_PATH}
                fill="none"
                stroke="rgba(209,254,23,0.28)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Inner Frosted Liquid-Glass Pocket with matching curve */}
            <div className="relative z-10">
              <div
                className="relative overflow-hidden"
                style={{ clipPath: `url(#${clipId})` }}
              >
              {/* Luminous olive-lime frosted glass at top melting into deep dark glass below */}
              <div
                className="absolute inset-0 backdrop-blur-2xl backdrop-saturate-200"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(209, 254, 23, 0.72) 0%, rgba(112, 162, 14, 0.62) 28%, rgba(28, 40, 12, 0.88) 58%, rgba(10, 13, 8, 0.96) 100%)",
                }}
              />
              {/* Soft liquid glass top-left specular gloss */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_60%_at_25%_0%,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.04)_48%,transparent_72%)]" />

              {/* Specular rim & fine dashed pocket stitch */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.62)" />
                    <stop offset="35%" stopColor="rgba(255,255,255,0.24)" />
                    <stop offset="100%" stopColor="rgba(255,255,255,0.14)" />
                  </linearGradient>
                </defs>
                <path
                  d={POCKET_OUTER_PATH}
                  fill="none"
                  stroke={`url(#${rimGradId})`}
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={POCKET_STITCH_PATH}
                  fill="none"
                  stroke="rgba(255,255,255,0.20)"
                  strokeWidth="1"
                  strokeDasharray="3.5 3.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {/* Minimal Spacious Pocket Content (just like Total Balance + pill in reference) */}
              <div className="relative z-10 px-4 pt-6 pb-5 sm:px-5 sm:pt-7 sm:pb-6 text-white">
                <p className="text-xs font-medium text-white/80 leading-none">
                  Total Saldo
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-[1.9rem] sm:text-[2.35rem] font-extrabold leading-none tracking-tight text-white tabular-nums drop-shadow-sm">
                    <AnimatedCurrency
                      value={totalBalance}
                      hidden={hidden}
                      maskedText={masked}
                    />
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setPeriod((p) => (p === "month" ? "all" : "month"))
                    }
                    title={`Filter: ${period === "month" ? monthToggleLabel : "Semua"}`}
                    aria-label="Filter Arus Kas"
                    className="group relative flex items-center justify-center rounded-full border border-white/20 bg-white/[0.08] px-2.5 py-1.5 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.24),0_2px_10px_rgba(0,0,0,0.35)] transition-all duration-200 hover:border-primary/50 hover:bg-white/[0.14] active:scale-95 shrink-0"
                  >
                    <span className="mr-1.5 text-[10px] font-bold tracking-wider uppercase text-white/90 transition-colors group-hover:text-primary">
                      {periodLabel}
                    </span>
                    <div className="relative flex items-center -space-x-1.5">
                      <div
                        className={cn(
                          "h-3 w-3 rounded-full bg-gradient-to-b from-white via-slate-100 to-slate-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] transition-all duration-300",
                          period === "month"
                            ? "z-10 scale-105 ring-1 ring-white/60"
                            : "z-0 opacity-55 scale-90",
                        )}
                      />
                      <div
                        className={cn(
                          "h-3 w-3 rounded-full bg-primary shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] transition-all duration-300",
                          period === "all"
                            ? "z-10 scale-105 ring-1 ring-primary/80"
                            : "z-0 opacity-55 scale-90",
                        )}
                      />
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Expandable Sisa Uang Bebas explanation (outside wallet pocket) */}
      {showUnallocatedInfo && unallocatedBalance !== undefined && (
        <div className="mt-2.5 rounded-2xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-[11px] leading-relaxed text-white/75 backdrop-blur-md">
          {UNALLOCATED_TOOLTIP}
          {hasBudgets &&
            ` (Sisa anggaran aktif: ${hidden ? "Rp * * * * *" : formatIDR(remainingBudgets)})`}
        </div>
      )}

      {/* Masuk & Keluar Liquid Glass Pills neatly below the wallet card */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <LiquidGlassSurface
          radius={24}
          glassColor="rgba(209, 254, 23, 0.10)"
          borderColor="rgba(209, 254, 23, 0.38)"
        >
          <div className="flex min-w-0 items-center gap-2 p-2.5 sm:p-3">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/20 text-primary">
              <ArrowDownLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-primary/90 leading-none">
                Masuk
              </p>
              <p className="mt-1 truncate text-[13px] font-bold text-white tabular-nums sm:text-sm md:text-base">
                <AnimatedCurrency
                  value={displayIncome}
                  hidden={hidden}
                  maskedText="Rp * * * * *"
                />
              </p>
            </div>
          </div>
        </LiquidGlassSurface>

        <LiquidGlassSurface
          radius={24}
          glassColor="rgba(244, 63, 94, 0.11)"
          borderColor="rgba(251, 113, 133, 0.38)"
        >
          <div className="flex min-w-0 items-center gap-2 p-2.5 sm:p-3">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/20 text-rose-400">
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-rose-400/80 leading-none">
                Keluar
              </p>
              <p className="mt-1 truncate text-[13px] font-bold text-white tabular-nums sm:text-sm md:text-base">
                <AnimatedCurrency
                  value={displayExpense}
                  hidden={hidden}
                  maskedText="Rp * * * * *"
                />
              </p>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>
    </div>
  );
}
