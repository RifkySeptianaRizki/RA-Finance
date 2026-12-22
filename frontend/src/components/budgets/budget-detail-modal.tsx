import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Flame,
  Pencil,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { BudgetWithSpend, ExpenseNature } from "@/types/database";
import {
  computeCycleProgress,
  formatIDR,
  formatPeriodRange,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { ResponsiveModal } from "@/components/ui/responsive-modal";

export function BudgetDetailModal({
  budget,
  open,
  onOpenChange,
  onEdit,
  cycleStartDay = 1,
  periodStart,
  periodEnd,
}: {
  budget: BudgetWithSpend | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (budget: BudgetWithSpend) => void;
  cycleStartDay?: number;
  periodStart?: string;
  periodEnd?: string;
}) {
  if (!budget) return null;

  const nature: ExpenseNature =
    budget.expense_nature ??
    budget.category?.expense_nature ??
    "spending_limit";
  const isFixedBill = nature === "fixed_bill";

  const limit = budget.limit_amount;
  const spent = budget.spent;
  const remaining = limit - spent;
  const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;

  const { dayIndex, totalDays, daysRemaining } = computeCycleProgress(
    periodStart,
    periodEnd,
  );
  const remainingDaysInclToday = Math.max(1, daysRemaining + 1);

  const idealPerDay = totalDays > 0 ? limit / totalDays : 0;
  const actualPerDay = dayIndex > 0 ? spent / dayIndex : 0;
  const safePerDayRemaining =
    remaining > 0 ? remaining / remainingDaysInclToday : 0;

  const over = !isFixedBill && spent > limit;
  const near = !isFixedBill && !over && limit > 0 && spent / limit >= 0.8;
  const billPaid = isFixedBill && spent >= limit;
  const billPartial = isFixedBill && spent > 0 && spent < limit;

  const statusBadge = isFixedBill
    ? billPaid
      ? {
          label: "Lunas · 100%",
          cls: "border-primary/35 bg-primary/15 text-primary",
        }
      : billPartial
        ? {
            label: `Terbayar ${pct}%`,
            cls: "border-sky-400/35 bg-sky-500/15 text-sky-300",
          }
        : {
            label: "Belum dibayar",
            cls: "border-white/15 bg-white/[0.06] text-white/70",
          }
    : over
      ? {
          label: `Terlampaui · ${pct}%`,
          cls: "border-rose-500/35 bg-rose-500/15 text-rose-400",
        }
      : near
        ? {
            label: `Hampir habis · ${pct}%`,
            cls: "border-amber-400/35 bg-amber-400/15 text-amber-300",
          }
        : {
            label: `Aman · ${pct}%`,
            cls: "border-primary/35 bg-primary/15 text-primary",
          };

  const barIndicator = isFixedBill
    ? billPaid
      ? "bg-primary/85"
      : billPartial
        ? "bg-sky-400/80"
        : "bg-white/20"
    : over
      ? "bg-rose-500/85"
      : near
        ? "bg-amber-400/80"
        : "bg-primary/85";

  const paceDiff = idealPerDay - actualPerDay;
  const isPaceHealthy = paceDiff >= 0;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Detail Anggaran"
      description={formatPeriodRange(periodStart, periodEnd, cycleStartDay)}
    >
      <div className="space-y-4">
        {/* Hero Summary Card */}
        <div className="rounded-3xl border border-white/[0.12] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-transparent p-4 space-y-3.5">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border",
                isFixedBill
                  ? "border-sky-400/30 bg-sky-500/15 text-sky-300"
                  : over
                    ? "border-rose-500/35 bg-rose-500/15 text-rose-400"
                    : "border-primary/30 bg-primary/15 text-primary",
              )}
            >
              <Icon
                name={budget.category?.icon_name?.trim() || "circle-dollar-sign"}
                className="h-5 w-5"
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-base font-bold text-white">
                  {budget.category?.name ?? "Kategori"}
                </p>
              </div>
              <p className="mt-0.5 text-xs text-white/60">
                {isFixedBill ? "Kewajiban / Tagihan Tetap" : "Batas Jatah Periode"}
              </p>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums",
                statusBadge.cls,
              )}
            >
              {statusBadge.label}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] text-white/55">
                  {isFixedBill ? "Sudah dibayar" : "Sudah terpakai"}
                </p>
                <p className="text-xl font-extrabold text-white tabular-nums">
                  <AnimatedCurrency value={spent} />
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-white/55">
                  {isFixedBill ? "Target tagihan" : "Batas anggaran"}
                </p>
                <p className="text-sm font-bold text-white/80 tabular-nums">
                  <AnimatedCurrency value={limit} />
                </p>
              </div>
            </div>

            <Progress
              value={Math.min(100, limit > 0 ? (spent / limit) * 100 : 0)}
              className="h-2 bg-white/[0.08]"
              indicatorClassName={barIndicator}
            />

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-white/60">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                Hari ke-{dayIndex} dari {totalDays} ({daysRemaining} hari lagi)
              </span>
              <span
                className={cn(
                  "font-bold tabular-nums",
                  over
                    ? "text-rose-400"
                    : remaining > 0
                      ? "text-primary"
                      : "text-white/80",
                )}
              >
                {over ? (
                  <AnimatedCurrency value={spent - limit} prefix="Lebih " />
                ) : isFixedBill && billPaid ? (
                  "Lunas"
                ) : (
                  <AnimatedCurrency
                    value={Math.max(0, remaining)}
                    prefix="Sisa "
                  />
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Daily Breakdown Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/60">
              Pembagian Per Hari
            </h3>
            <span className="text-[11px] text-white/45 tabular-nums">
              Siklus {totalDays} hari
            </span>
          </div>

          {isFixedBill ? (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[11px] font-medium text-white/55">
                  Sisihkan / Hari
                </p>
                <p className="mt-1 text-sm sm:text-base font-extrabold text-primary tabular-nums">
                  <AnimatedCurrency value={idealPerDay} />
                </p>
                <p className="mt-0.5 text-[10.5px] text-white/45">
                  {formatIDR(limit)} ÷ {totalDays} hari
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[11px] font-medium text-white/55">
                  {billPaid ? "Status Pelunasan" : "Kurang Bayar / Hari"}
                </p>
                <p
                  className={cn(
                    "mt-1 text-sm sm:text-base font-extrabold tabular-nums",
                    billPaid ? "text-primary" : "text-sky-300",
                  )}
                >
                  {billPaid ? (
                    "Lunas"
                  ) : (
                    <AnimatedCurrency value={safePerDayRemaining} />
                  )}
                </p>
                <p className="mt-0.5 text-[10.5px] text-white/45">
                  {billPaid
                    ? "Kewajiban periode ini terpenuhi"
                    : `Sisa ${remainingDaysInclToday} hari aktif`}
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-[10.5px] font-medium text-white/55">
                    Jatah Ideal / Hari
                  </p>
                  <p className="mt-1 text-[13px] sm:text-sm font-extrabold text-white tabular-nums">
                    <AnimatedCurrency value={idealPerDay} />
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/40">
                    ÷ {totalDays} hari
                  </p>
                </div>

                <div className="rounded-2xl border border-primary/25 bg-primary/[0.07] p-3">
                  <p className="text-[10.5px] font-medium text-primary/90">
                    Sisa Aman / Hari
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-[13px] sm:text-sm font-extrabold tabular-nums",
                      over ? "text-rose-400" : "text-primary",
                    )}
                  >
                    <AnimatedCurrency value={safePerDayRemaining} />
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/50">
                    {remainingDaysInclToday} hari tersisa
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-[10.5px] font-medium text-white/55">
                    Aktual / Hari
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-[13px] sm:text-sm font-extrabold tabular-nums",
                      actualPerDay > idealPerDay
                        ? "text-amber-300"
                        : "text-white",
                    )}
                  >
                    <AnimatedCurrency value={actualPerDay} />
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/40">
                    {dayIndex} hari berjalan
                  </p>
                </div>
              </div>

              {/* Pace Insight Pill */}
              <div
                className={cn(
                  "flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed",
                  over
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                    : isPaceHealthy
                      ? "border-primary/25 bg-primary/[0.08] text-white/85"
                      : "border-amber-400/30 bg-amber-400/10 text-amber-100",
                )}
              >
                {over ? (
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                ) : isPaceHealthy ? (
                  <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                ) : (
                  <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                )}
                <p>
                  {over
                    ? `Anggaran sudah melebihi batas sebesar ${formatIDR(spent - limit)}. Hindari pengeluaran tambahan di kategori ini hingga siklus berikutnya.`
                    : isPaceHealthy
                      ? `Ritme pengeluaranmu terkendali — lebih hemat ${formatIDR(paceDiff)}/hari dari jatah ideal. Kamu punya ruang ${formatIDR(safePerDayRemaining)}/hari hingga akhir periode.`
                      : `Rata-rata pengeluaranmu lebih tinggi ${formatIDR(Math.abs(paceDiff))}/hari dari jatah ideal. Batasi maksimal ${formatIDR(safePerDayRemaining)}/hari agar tidak melebihi anggaran.`}
                </p>
              </div>
            </>
          )}

          {isFixedBill && billPaid && (
            <div className="flex items-center gap-2 rounded-2xl border border-primary/25 bg-primary/[0.08] px-3.5 py-2.5 text-xs text-white/85">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>
                Kewajiban tetap periode ini sudah terpenuhi 100%.
              </span>
            </div>
          )}

          {isFixedBill && !billPaid && (
            <div className="flex items-center gap-2 rounded-2xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-100">
              <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
              <span>
                Sisihkan sekitar{" "}
                <strong className="font-bold text-white">
                  {formatIDR(safePerDayRemaining)}/hari
                </strong>{" "}
                untuk melunasi sisa tagihan {formatIDR(Math.max(0, remaining))}.
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1 gap-1.5"
            asChild
          >
            <Link
              to={`/transactions?category=${budget.category_id}`}
              onClick={() => onOpenChange(false)}
            >
              Lihat transaksi
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            type="button"
            size="lg"
            className="flex-1 gap-1.5"
            onClick={() => {
              onOpenChange(false);
              onEdit(budget);
            }}
          >
            <Pencil className="h-4 w-4" />
            Ubah anggaran
          </Button>
        </div>
      </div>
    </ResponsiveModal>
  );
}
