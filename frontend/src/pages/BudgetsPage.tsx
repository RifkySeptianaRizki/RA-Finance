import * as React from "react";
import { useBudgets, useCategories } from "@/hooks/useFinanceQueries";
import { BudgetsView } from "@/components/budgets/budgets-view";
import { BudgetsPageSkeleton } from "@/components/ui/page-skeletons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function BudgetsPage() {
  const {
    data,
    isLoading: budgetsLoading,
    isError,
    error,
    refetch,
  } = useBudgets();
  const budgets = React.useMemo(() => data?.items ?? [], [data?.items]);
  const meta = data?.meta;
  const { data: categories = [], isLoading: categoriesLoading } = useCategories();

  const availableCategories = React.useMemo(() => {
    const budgetedIds = new Set(budgets.map((b) => b.category_id));
    return categories.filter(
      (c) => c.type === "expense" && !budgetedIds.has(c.id),
    );
  }, [budgets, categories]);

  if (budgetsLoading || categoriesLoading) {
    return <BudgetsPageSkeleton />;
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-xl p-6 text-center space-y-3">
        <p className="font-semibold text-destructive">Gagal memuat anggaran</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Terjadi kesalahan."}
        </p>
        <Button onClick={() => void refetch()} size="sm">
          Coba lagi
        </Button>
      </Card>
    );
  }

  return (
    <BudgetsView
      budgets={budgets}
      availableCategories={availableCategories}
      cycleStartDay={meta?.cycle_start_day ?? 1}
      periodStart={meta?.period_start}
      periodEnd={meta?.period_end}
    />
  );
}
