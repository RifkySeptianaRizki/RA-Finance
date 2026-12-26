import {
  useDashboard,
  useUnallocatedBalance,
} from "@/hooks/useFinanceQueries";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/page-skeletons";
import { Button } from "@/components/ui/button";
import { BalanceCard } from "@/components/dashboard/balance-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import {
  CashflowStatsWidget,
  CycleOverviewWidget,
  SummaryWidgets,
} from "@/components/dashboard/summary-widgets";

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const unallocated = useUnallocatedBalance(data?.accounts, data?.budgets);

  if (isLoading) {
    return <DashboardSkeleton />;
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

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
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
            unallocatedBalance={unallocated.unallocatedBalance}
            remainingBudgets={unallocated.remainingBudgets}
            hasBudgets={unallocated.hasBudgets}
          />

          <QuickActions />

          <div className="lg:hidden">
            <CycleOverviewWidget
              monthIncome={data.month_income}
              monthExpense={data.month_expense}
              cycleStartDay={data.cycle_start_day}
              periodStart={data.period_start}
              periodEnd={data.period_end}
              series={data.series}
            />
          </div>

          <Card className="p-4 sm:p-5">
            <CashflowChart series={data.series} />
          </Card>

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
            series={data.series}
          />
        </aside>
      </div>
    </div>
  );
}
