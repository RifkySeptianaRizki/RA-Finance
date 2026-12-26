import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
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
          label: "Lunas",
          cls: "border-primary/35 bg-primary/15 text-primary",
        }
      : billPartial
        ? {
            label: `Terbayar ${pct}%`,
            cls: "border-sky-400/35 bg-sky-500/15 text-sky-300",
          }
        : {
            label: "Belum dibayar",
            cls: "border-white/15 bg-white/[0.06] text-white/80",
          }
    : over
      ? {
          label: `Terlampaui ${pct}%`,
          cls: "border-rose-500/35 bg-rose-500/15 text-rose-300",
        }
      : near
        ? {
            label: `Hampir habis ${pct}%`,
            cls: "border-amber-400/35 bg-amber-400/15 text-amber-300",
          }
        : {
            label: `Aman ${pct}%`,
            cls: "border-primary/35 bg-primary/15 text-primary",
          };

  const barIndicator = isFixedBill
    ? billPaid
      ? "bg-primary/85"
      : billPartial
        ? "bg-sky-400/80"
        : "bg-white/25"
    : over
      ? "bg-rose-500/85"
      : near
        ? "bg-amber-400/80"
        : "bg-primary/85";

  const paceDiff = idealPerDay - actualPerDay;
  const isPaceHealthy = paceDiff >= 0;

  const paceNote = isFixedBill
    ? billPaid
      ? "Tagihan periode ini sudah lunas."
      : `Sisihkan ${formatIDR(safePerDayRemaining)}/hari selama ${remainingDaysInclToday} hari tersisa.`
    : over
      ? `Melebihi batas ${formatIDR(spent - limit)}. Tahan pengeluaran di kategori ini.`
      : isPaceHealthy
        ? `Ritme aman, lebih hemat ${formatIDR(paceDiff)}/hari dari jatah ideal.`
        : `Lebih tinggi ${formatIDR(Math.abs(paceDiff))}/hari dari jatah ideal.`;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Detail Anggaran"
      description={formatPeriodRange(periodStart, periodEnd, cycleStartDay)}
    >
      <div className="space-y-5">
        {/* Category Header */}
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border",
              isFixedBill
                ? "border-sky-400/30 bg-sky-500/15 text-sky-300"
                : over
                  ? "border-rose-500/35 bg-rose-500/15 text-rose-300"
                  : "border-primary/30 bg-primary/15 text-primary",
            )}
          >
            <Icon
              name={budget.category?.icon_name?.trim() || "circle-dollar-sign"}
              className="h-5 w-5"
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-white">
              {budget.category?.name ?? "Kategori"}
            </p>
            <p className="text-xs text-white/65">
              {isFixedBill ? "Tagihan tetap" : "Batas periode"}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums",
              statusBadge.cls,
            )}
          >
            {statusBadge.label}
          </span>
        </div>

        {/* Main Progress Summary */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-white/65">
                {over
                  ? "Melebihi batas"
                  : isFixedBill && billPaid
                    ? "Status tagihan"
                    : "Sisa anggaran"}
              </p>
              <p
                className={cn(
                  "mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums",
                  over
                    ? "text-rose-300"
                    : remaining > 0 || billPaid
                      ? "text-white"
                      : "text-white/80",
                )}
              >
                {over ? (
                  <AnimatedCurrency value={spent - limit} />
                ) : isFixedBill && billPaid ? (
                  "Lunas"
                ) : (
                  <AnimatedCurrency value={Math.max(0, remaining)} />
                )}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs text-white/65">
                {isFixedBill ? "Terbayar" : "Terpakai"}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white/90 tabular-nums">
                {formatIDR(spent)}{" "}
                <span className="font-normal text-white/65">
                  / {formatIDR(limit)}
                </span>
              </p>
            </div>
          </div>

          <Progress
            value={Math.min(100, limit > 0 ? (spent / limit) * 100 : 0)}
            className="h-2 bg-white/[0.08]"
            indicatorClassName={barIndicator}
          />

          <div className="flex items-center justify-between text-xs text-white/65 tabular-nums">
            <span>
              Hari ke-{dayIndex} dari {totalDays}
            </span>
            <span>{daysRemaining} hari lagi</span>
          </div>
        </div>

        {/* Compact Daily Metrics (2 key numbers + 1 concise note) */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
              <p className="text-xs text-white/65">
                {isFixedBill ? "Target / hari" : "Aman / hari"}
              </p>
              <p
                className={cn(
                  "mt-1 text-base font-bold tabular-nums",
                  over
                    ? "text-rose-300"
                    : isFixedBill
                      ? "text-white"
                      : "text-primary",
                )}
              >
                <AnimatedCurrency
                  value={isFixedBill ? idealPerDay : safePerDayRemaining}
                />
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
              <p className="text-xs text-white/65">
                {isFixedBill
                  ? billPaid
                    ? "Sisa tagihan"
                    : "Sisihkan / hari"
                  : "Rata-rata / hari"}
              </p>
              <p
                className={cn(
                  "mt-1 text-base font-bold tabular-nums",
                  isFixedBill
                    ? billPaid
                      ? "text-primary"
                      : "text-sky-300"
                    : actualPerDay > idealPerDay
                      ? "text-amber-300"
                      : "text-white",
                )}
              >
                {isFixedBill && billPaid ? (
                  "Rp 0"
                ) : (
                  <AnimatedCurrency
                    value={isFixedBill ? safePerDayRemaining : actualPerDay}
                  />
                )}
              </p>
            </div>
          </div>

          <p
            className={cn(
              "px-1 text-xs leading-relaxed",
              over
                ? "text-rose-300"
                : !isFixedBill && !isPaceHealthy
                  ? "text-amber-200"
                  : "text-white/70",
            )}
          >
            {paceNote}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            asChild
          >
            <Link
              to={`/transactions?category=${budget.category_id}`}
              onClick={() => onOpenChange(false)}
            >
              Lihat transaksi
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
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Ubah anggaran
          </Button>
        </div>
      </div>
    </ResponsiveModal>
  );
}
