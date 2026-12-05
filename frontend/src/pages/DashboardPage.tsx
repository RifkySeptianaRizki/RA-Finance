import * as React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useDashboard, useProfile } from "@/hooks/useFinanceQueries";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BalanceCard } from "@/components/dashboard/balance-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import {
  CashflowStatsWidget,
  CycleOverviewWidget,
  SummaryWidgets,
} from "@/components/dashboard/summary-widgets";

function formatTodayGreetingDate(): string {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function greetingName(email?: string | null, fullName?: string | null): string {
  const clean = fullName?.trim();
  if (clean) return clean;
  const raw = email?.split("@")[0] || "Pengguna";
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data, isLoading, isError, error, refetch } = useDashboard();

  const seriesSummary = React.useMemo(() => {
    const pts = data?.series ?? [];
    let income = 0;
    let expense = 0;
    for (const p of pts) {
      income += p.income;
      expense += p.expense;
    }
    return {
      income,
      expense,
      net: income - expense,
      hasActivity: income > 0 || expense > 0,
    };
  }, [data?.series]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-2">
          <Skeleton className="h-56 w-full rounded-3xl" />
          <Skeleton className="h-28 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
        <div className="hidden min-w-0 space-y-5 lg:block">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-52 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="font-semibold text-destructive">
          Gagal memuat ringkasan dasbor
        </p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Terjadi kesalahan jaringan."}
        </p>
        <Button onClick={() => void refetch()} size="sm">
          Coba lagi
        </Button>
      </Card>
    );
  }

  const displayName = greetingName(user?.email, profile?.full_name);

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="min-w-0 md:hidden">
        <p className="truncate text-lg font-semibold leading-tight text-foreground">
          Halo, {displayName}
        </p>
        <p className="mt-0.5 text-[13px] leading-tight text-muted-foreground">
          {formatTodayGreetingDate()}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-2">
          <BalanceCard
            totalBalance={data.total_balance}
            monthIncome={data.month_income}
            monthExpense={data.month_expense}
            allIncome={data.all_income}
            allExpense={data.all_expense}
            accountCount={data.accounts.length}
            cycleStartDay={data.cycle_start_day}
            periodStart={data.period_start}
            periodEnd={data.period_end}
          />

          <Card className="p-3.5 sm:p-4">
            <QuickActions />
          </Card>

          <div className="lg:hidden">
            <CycleOverviewWidget
              monthIncome={data.month_income}
              monthExpense={data.month_expense}
              cycleStartDay={data.cycle_start_day}
              periodStart={data.period_start}
              periodEnd={data.period_end}
            />
          </div>

          <Card className="p-4 sm:p-5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-bold tracking-tight">Arus kas</h2>
                <span className="text-xs text-muted-foreground">
                  14 hari terakhir
                </span>
              </div>
              {seriesSummary.hasActivity && (
                <span
                  className={cn(
                    "text-xs font-semibold tabular-nums",
                    seriesSummary.net >= 0 ? "text-primary" : "text-rose-400",
                  )}
                >
                  {seriesSummary.net >= 0 ? "+" : "-"}
                  {formatIDR(Math.abs(seriesSummary.net))}
                </span>
              )}
            </div>
            <CashflowChart series={data.series} />
          </Card>

          <RecentTransactions transactions={data.recent_transactions} />

          <div className="lg:hidden">
            <CashflowStatsWidget
              monthExpense={data.month_expense}
              allIncome={data.all_income}
              allExpense={data.all_expense}
              periodStart={data.period_start}
              periodEnd={data.period_end}
            />
          </div>
        </div>

        <aside className="hidden min-w-0 lg:block">
          <SummaryWidgets
            monthIncome={data.month_income}
            monthExpense={data.month_expense}
            allIncome={data.all_income}
            allExpense={data.all_expense}
            cycleStartDay={data.cycle_start_day}
            periodStart={data.period_start}
            periodEnd={data.period_end}
          />
        </aside>
      </div>
    </div>
  );
}
