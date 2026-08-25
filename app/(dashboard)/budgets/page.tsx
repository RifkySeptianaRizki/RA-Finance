import { getBudgetsWithSpend, getCategories } from "@/lib/data";
import { BudgetsView } from "@/components/budgets/budgets-view";

// Spending is recomputed from this month's transactions on every load.
export const dynamic = "force-dynamic";

export default async function BudgetsPage() {
  const [budgets, categories] = await Promise.all([
    getBudgetsWithSpend(),
    getCategories(),
  ]);

  // Only expense categories without an existing budget can get a new one.
  const budgetedIds = new Set(budgets.map((b) => b.category_id));
  const availableCategories = categories.filter(
    (c) => c.type === "expense" && !budgetedIds.has(c.id),
  );

  return (
    <BudgetsView budgets={budgets} availableCategories={availableCategories} />
  );
}
