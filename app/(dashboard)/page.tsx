import {
  getDashboardData,
  getTransactions,
  getBudgetsWithSpend,
  getUser,
} from "@/lib/data";
import { formatMonthLabel } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { BalanceCard } from "@/components/dashboard/balance-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { SummaryWidgets } from "@/components/dashboard/summary-widgets";

/**
 * Dashboard home. Aggregates balance across accounts, this month's income /
 * expense, a 14-day cash-flow chart and the five most recent transactions.
 * Mobile stacks everything in one column; desktop uses a 3-column grid with a
 * right-hand analytics rail (wallets + budgets).
 */
export default async function DashboardPage() {
  // Independent reads — fetch in parallel.
  const [dashboard, recent, budgets, user] = await Promise.all([
    getDashboardData(),
    getTransactions({ limit: 5 }),
    getBudgetsWithSpend(),
    getUser(),
  ]);

  const name = greetingName(user?.email);

  return (
    <div className="space-y-6">

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <BalanceCard
            totalBalance={dashboard.totalBalance}
            monthIncome={dashboard.monthIncome}
            monthExpense={dashboard.monthExpense}
            allIncome={dashboard.allIncome}
            allExpense={dashboard.allExpense}
            accountCount={dashboard.accounts.length}
          />

          <Card className="p-4">
            <QuickActions />
          </Card>

          <Card className="p-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-bold">Arus kas</h2>
              <span className="text-xs text-muted-foreground">
                14 hari terakhir
              </span>
            </div>
            <CashflowChart series={dashboard.series} />
          </Card>

          <RecentTransactions transactions={recent} />
        </div>

        {/* Analytics rail (desktop only; mobile uses dedicated pages) */}
        <aside className="hidden lg:block">
          <SummaryWidgets accounts={dashboard.accounts} budgets={budgets} />
        </aside>
      </div>
    </div>
  );
}

/** Derive a short display name from the email local-part. */
function greetingName(email?: string | null): string {
  if (!email) return "";
  const local = email.split("@")[0] ?? "";
  const first = local.split(/[._-]/)[0] ?? local;
  if (!first) return "";
  return first.charAt(0).toUpperCase() + first.slice(1);
}
