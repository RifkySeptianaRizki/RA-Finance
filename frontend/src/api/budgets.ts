import { apiRequest, apiRequestWithMeta } from "./client";
import { todayISO } from "@/lib/format";
import type { Budget, BudgetWithSpend, PeriodMeta } from "@/types/database";

export interface BudgetInput {
  category_id: string;
  limit_amount: number;
}

export async function fetchBudgets(): Promise<{
  items: BudgetWithSpend[];
  meta?: PeriodMeta;
}> {
  const params = new URLSearchParams({ today: todayISO() });
  const res = await apiRequestWithMeta<BudgetWithSpend[], PeriodMeta>(
    `/budgets?${params.toString()}`,
  );
  return { items: res.data, meta: res.meta };
}

export function createBudget(input: BudgetInput): Promise<Budget> {
  return apiRequest<Budget>("/budgets", {
    method: "POST",
    body: JSON.stringify({
      category_id: input.category_id,
      limit_amount: Math.round(input.limit_amount),
    }),
  });
}

export function updateBudget(id: string, limit_amount: number): Promise<Budget> {
  return apiRequest<Budget>(`/budgets/${id}`, {
    method: "PUT",
    body: JSON.stringify({ limit_amount: Math.round(limit_amount) }),
  });
}

export function deleteBudget(
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/budgets/${id}`, {
    method: "DELETE",
  });
}
