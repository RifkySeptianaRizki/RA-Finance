import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Calendar, ChevronRight, TrendingUp } from "lucide-react";
import type { DashboardSeriesPoint } from "@/types/database";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import {
  computeCycleProgress,
  formatPeriodRange,
} from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { CycleCalendar } from "@/components/dashboard/cycle-calendar";
import { cn } from "@/lib/utils";

export function SummaryWidgets({
  monthIncome = 0,
  monthExpense = 0,
  allIncome = 0,
  allExpense = 0,
  cycleStartDay = 1,
  periodStart,
  periodEnd,
  series = [],
}: {
  monthIncome?: number;
  monthExpense?: number;
  allIncome?: number;
  allExpense?: number;
  cycleStartDay?: number;
  periodStart?: string;
  periodEnd?: string;
  series?: DashboardSeriesPoint[];
}) {
  return (
    <div className="space-y-5">
      <CycleOverviewWidget
        monthIncome={monthIncome}
        monthExpense={monthExpense}
        cycleStartDay={cycleStartDay}
        periodStart={periodStart}
        periodEnd={periodEnd}
        series={series}
      />
      <CashflowStatsWidget
        monthExpense={monthExpense}
        allIncome={allIncome}
        allExpense={allExpense}
        periodStart={periodStart}
        periodEnd={periodEnd}
      />
    </div>
  );
}

function WidgetHeader({
  title,
  subtitle,
  to,
  actionLabel = "Kelola",
  inlineSubtitle = false,
}: {
  title: string;
  subtitle?: string;
  to?: string;
  actionLabel?: string;
  inlineSubtitle?: boolean;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <div
        className={cn(
          "min-w-0",
          inlineSubtitle && "flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
        )}
      >
        <h3 className="text-base font-bold tracking-tight">{title}</h3>
        {subtitle && (
          <p
            className={cn(
              "text-xs text-muted-foreground",
              !inlineSubtitle && "mt-0.5",
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
      {to && (
        <Link
          to={to}
          className="flex shrink-0 items-center gap-0.5 text-xs sm:text-sm font-semibold text-primary transition-opacity hover:opacity-80"
        >
          {actionLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function CycleOverviewWidget({
  monthIncome,
  monthExpense,
  cycleStartDay = 1,
  periodStart,
  periodEnd,
  series = [],
}: {
  monthIncome: number;
  monthExpense: number;
  cycleStartDay?: number;
  periodStart?: string;
  periodEnd?: string;
  series?: DashboardSeriesPoint[];
}) {
  const { dayIndex, totalDays, daysRemaining, pct } = computeCycleProgress(
    periodStart,
    periodEnd,
  );
  const net = monthIncome - monthExpense;
  const spendRatio =
    monthIncome > 0 ? Math.round((monthExpense / monthIncome) * 100) : null;

  return (
    <Card className="p-4 sm:p-5">
      <WidgetHeader
        title="Siklus Periode"
        subtitle={formatPeriodRange(periodStart, periodEnd, cycleStartDay)}
        inlineSubtitle
        actionLabel="Atur"
        to="/settings"
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
            Hari ke-{dayIndex} dari {totalDays}
          </span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              daysRemaining <= 3 ? "text-primary" : "text-white/80",
            )}
          >
            {daysRemaining === 0
              ? "Hari terakhir siklus"
              : `Sisa ${daysRemaining} hari`}
          </span>
        </div>
        <Progress value={pct} />
      </div>

      <CycleCalendar
        cycleStartDay={cycleStartDay}
        periodStart={periodStart}
        periodEnd={periodEnd}
        series={series}
      />

      <div className="mt-3 grid grid-cols-2 divide-x divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-white/[0.03] text-center">
        <div className="min-w-0 px-3.5 py-2.5">
          <p className="text-[11px] font-medium text-white/65">
            Arus Bersih
          </p>
          <p
            className={cn(
              "mt-0.5 truncate text-sm font-bold tabular-nums",
              net >= 0 ? "text-primary" : "text-rose-400",
            )}
          >
            <AnimatedCurrency
              value={Math.abs(net)}
              prefix={net > 0 ? "+" : net < 0 ? "-" : ""}
            />
          </p>
        </div>

        <div className="min-w-0 px-3.5 py-2.5">
          <p className="text-[11px] font-medium text-white/65">
            Rasio Keluar
          </p>
          {spendRatio !== null ? (
            <p
              className={cn(
                "mt-0.5 truncate text-sm font-bold tabular-nums",
                spendRatio > 100
                  ? "text-rose-400"
                  : spendRatio >= 85
                    ? "text-amber-400"
                    : "text-foreground",
              )}
            >
              {spendRatio}% dari masuk
            </p>
          ) : (
            <p className="mt-0.5 truncate text-xs font-semibold text-white/70">
              {monthExpense > 0 ? "Belum ada masuk" : "Belum ada arus"}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

export function CashflowStatsWidget({
  monthExpense,
  allIncome,
  allExpense,
  periodStart,
  periodEnd,
}: {
  monthExpense: number;
  allIncome: number;
  allExpense: number;
  periodStart?: string;
  periodEnd?: string;
}) {
  const { dayIndex } = computeCycleProgress(periodStart, periodEnd);
  const dailyExpenseAvg = dayIndex > 0 ? monthExpense / dayIndex : 0;
  const allNet = allIncome - allExpense;

  return (
    <Card className="p-4 sm:p-5">
      <WidgetHeader
        title="Ringkasan Aktivitas"
        subtitle="Rata-rata & total keseluruhan"
        actionLabel="Lihat semua"
        to="/transactions"
      />

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <TrendingUp className="h-4 w-4 shrink-0 text-primary" />
            Rata-rata keluar / hari
          </span>
          <span className="text-[13px] font-bold tabular-nums text-foreground">
            <AnimatedCurrency value={dailyExpenseAvg} />
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <p className="flex items-center gap-1 text-[11px] font-medium text-primary/90">
              <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" />
              Total Masuk
            </p>
            <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums text-white">
              <AnimatedCurrency value={allIncome} />
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-400/90">
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              Total Keluar
            </p>
            <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums text-white">
              <AnimatedCurrency value={allExpense} />
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-xs">
          <span className="text-muted-foreground">Akumulasi bersih</span>
          <span
            className={cn(
              "font-bold tabular-nums",
              allNet >= 0 ? "text-primary" : "text-rose-400",
            )}
          >
            <AnimatedCurrency
              value={Math.abs(allNet)}
              prefix={allNet > 0 ? "+" : allNet < 0 ? "-" : ""}
            />
          </span>
        </div>
      </div>
    </Card>
  );
}
