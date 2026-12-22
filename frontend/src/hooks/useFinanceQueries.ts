import { useCallback, useMemo } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import type {
  Account,
  BudgetWithSpend,
  Category,
  DashboardData,
  PeriodMeta,
  TransactionsMeta,
  TransactionWithRelations,
} from "@/types/database";
import { fetchDashboard } from "@/api/dashboard";
import {
  archiveAccount,
  createAccount,
  deleteAccount,
  fetchAccounts,
  updateAccount,
  type AccountInput,
} from "@/api/accounts";
import {
  createTransaction,
  deleteTransaction,
  fetchTransactions,
  updateTransaction,
  type TransactionFilters,
  type TransactionInput,
} from "@/api/transactions";
import {
  createBudget,
  deleteBudget,
  fetchBudgets,
  updateBudget,
  type BudgetInput,
} from "@/api/budgets";
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
  type CategoryInput,
} from "@/api/categories";
import {
  fetchProfile,
  updateProfile,
  type ProfileInput,
} from "@/api/profile";
import { emitActivityNotification } from "@/contexts/NotificationContext";
import { formatIDR } from "@/lib/format";
import { supabase } from "@/lib/supabase";

const STALE_FAST_MS = 1000 * 30; // 30s for dashboard, accounts, budgets, transactions
const STALE_STATIC_MS = 1000 * 60 * 5; // 5m for categories & profile

export type TransactionsPageData = {
  items: TransactionWithRelations[];
  meta?: TransactionsMeta;
};

export type BudgetsQueryData = {
  items: BudgetWithSpend[];
  meta?: PeriodMeta;
};

export const queryKeys = {
  dashboard: ["dashboard"] as const,
  accounts: ["accounts"] as const,
  transactions: (filters?: TransactionFilters) =>
    ["transactions", "list", filters ?? {}] as const,
  infiniteTransactions: (filters?: Omit<TransactionFilters, "cursor" | "page" | "offset">) =>
    ["transactions", "infinite", filters ?? {}] as const,
  budgets: ["budgets"] as const,
  categories: ["categories"] as const,
  profile: ["profile"] as const,
};

export function useDashboard() {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => {
      const data = await fetchDashboard();

      // Seed/sync budgets cache from dashboard payload to eliminate duplicate /budgets fetch
      qc.setQueryData<BudgetsQueryData>(queryKeys.budgets, {
        items: data.budgets,
        meta: {
          cycle_start_day: data.cycle_start_day,
          period_start: data.period_start,
          period_end: data.period_end,
        },
      });

      // Keep existing accounts cache balances synchronized while preserving tx_count if already loaded
      const existingAccounts = qc.getQueryData<Account[]>(queryKeys.accounts);
      if (existingAccounts && existingAccounts.length > 0) {
        const txCountById = new Map(
          existingAccounts.map((acc) => [acc.id, acc.tx_count]),
        );
        qc.setQueryData<Account[]>(
          queryKeys.accounts,
          data.accounts.map((acc) => ({
            ...acc,
            tx_count: txCountById.get(acc.id) ?? acc.tx_count,
          })),
        );
      }

      return data;
    },
    staleTime: STALE_FAST_MS,
  });
}

export interface UnallocatedBalanceSummary {
  totalBalance: number;
  remainingBudgets: number;
  unallocatedBalance: number;
  hasBudgets: boolean;
  isDeficit: boolean;
}

const EMPTY_ACCOUNTS: readonly Pick<Account, "balance">[] = [];
const EMPTY_BUDGETS: readonly Pick<
  BudgetWithSpend,
  "limit_amount" | "spent"
>[] = [];

export function computeUnallocatedBalance(
  accounts: readonly Pick<Account, "balance">[],
  budgets: readonly Pick<BudgetWithSpend, "limit_amount" | "spent">[],
): UnallocatedBalanceSummary {
  const totalBalance = accounts.reduce(
    (sum, acc) => sum + (Number.isFinite(acc.balance) ? acc.balance : 0),
    0,
  );
  const remainingBudgets = budgets.reduce((sum, budget) => {
    const limit = Number.isFinite(budget.limit_amount)
      ? budget.limit_amount
      : 0;
    const spent = Number.isFinite(budget.spent) ? budget.spent : 0;
    return sum + Math.max(0, limit - spent);
  }, 0);

  const roundedUnallocated =
    Math.round((totalBalance - remainingBudgets) * 100) / 100;
  const unallocatedBalance =
    Object.is(roundedUnallocated, -0) || Math.abs(roundedUnallocated) < 0.005
      ? 0
      : roundedUnallocated;

  return {
    totalBalance: Math.round(totalBalance * 100) / 100,
    remainingBudgets: Math.round(remainingBudgets * 100) / 100,
    unallocatedBalance,
    hasBudgets: budgets.length > 0,
    isDeficit: unallocatedBalance < 0,
  };
}

export function useUnallocatedBalance(
  accounts?: readonly Pick<Account, "balance">[],
  budgets?: readonly Pick<BudgetWithSpend, "limit_amount" | "spent">[],
): UnallocatedBalanceSummary {
  const needsDashboard = accounts === undefined || budgets === undefined;
  const { data: dashboard } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: fetchDashboard,
    staleTime: STALE_FAST_MS,
    enabled: needsDashboard,
  });

  const resolvedAccounts = accounts ?? dashboard?.accounts ?? EMPTY_ACCOUNTS;
  const resolvedBudgets = budgets ?? dashboard?.budgets ?? EMPTY_BUDGETS;

  return useMemo(
    () => computeUnallocatedBalance(resolvedAccounts, resolvedBudgets),
    [resolvedAccounts, resolvedBudgets],
  );
}

export function useAccounts(options?: { enabled?: boolean }) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.accounts,
    queryFn: fetchAccounts,
    staleTime: STALE_FAST_MS,
    enabled: options?.enabled ?? true,
    placeholderData: () =>
      qc.getQueryData<DashboardData>(queryKeys.dashboard)?.accounts,
  });
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: queryKeys.transactions(filters),
    queryFn: () => fetchTransactions(filters),
    staleTime: STALE_FAST_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteTransactions(
  filters: Omit<TransactionFilters, "cursor" | "page" | "offset"> = {},
  pageSize = 30,
) {
  const normalizedFilters = useMemo(
    () => ({ ...filters, limit: pageSize }),
    [filters, pageSize],
  );

  return useInfiniteQuery({
    queryKey: queryKeys.infiniteTransactions(normalizedFilters),
    queryFn: ({ pageParam }) =>
      fetchTransactions({
        ...normalizedFilters,
        cursor: pageParam || undefined,
      }),
    initialPageParam: "" as string,
    getNextPageParam: (lastPage) =>
      lastPage.meta?.has_more && lastPage.meta?.next_cursor
        ? lastPage.meta.next_cursor
        : undefined,
    staleTime: STALE_FAST_MS,
    placeholderData: keepPreviousData,
  });
}

export function useBudgets() {
  return useQuery({
    queryKey: queryKeys.budgets,
    queryFn: fetchBudgets,
    staleTime: STALE_FAST_MS,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
    staleTime: STALE_STATIC_MS,
  });
}

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: fetchProfile,
    staleTime: STALE_STATIC_MS,
  });
}

/**
 * Prefetches both route JS chunks and TanStack Query caches on navigation hover/focus
 * so page transitions feel instantaneous.
 */
export function usePrefetchRoute() {
  const qc = useQueryClient();

  return useCallback(
    (href: string) => {
      if (href === "/") {
        void import("@/pages/DashboardPage");
        void qc.prefetchQuery({
          queryKey: queryKeys.dashboard,
          queryFn: fetchDashboard,
          staleTime: STALE_FAST_MS,
        });
      } else if (href.startsWith("/transactions")) {
        void import("@/pages/TransactionsPage");
        const defaultFilter = { range: "month" as const, limit: 30 };
        void qc.prefetchInfiniteQuery({
          queryKey: queryKeys.infiniteTransactions(defaultFilter),
          queryFn: ({ pageParam }) =>
            fetchTransactions({
              ...defaultFilter,
              cursor: pageParam || undefined,
            }),
          initialPageParam: "" as string,
          getNextPageParam: (lastPage: TransactionsPageData) =>
            lastPage.meta?.has_more && lastPage.meta?.next_cursor
              ? lastPage.meta.next_cursor
              : undefined,
          staleTime: STALE_FAST_MS,
        });
        void qc.prefetchQuery({
          queryKey: queryKeys.categories,
          queryFn: fetchCategories,
          staleTime: STALE_STATIC_MS,
        });
      } else if (href.startsWith("/accounts")) {
        void import("@/pages/AccountsPage");
        void qc.prefetchQuery({
          queryKey: queryKeys.accounts,
          queryFn: fetchAccounts,
          staleTime: STALE_FAST_MS,
        });
      } else if (href.startsWith("/budgets")) {
        void import("@/pages/BudgetsPage");
        void qc.prefetchQuery({
          queryKey: queryKeys.budgets,
          queryFn: fetchBudgets,
          staleTime: STALE_FAST_MS,
        });
        void qc.prefetchQuery({
          queryKey: queryKeys.categories,
          queryFn: fetchCategories,
          staleTime: STALE_STATIC_MS,
        });
      } else if (href.startsWith("/settings")) {
        void import("@/pages/SettingsPage");
        void qc.prefetchQuery({
          queryKey: queryKeys.profile,
          queryFn: fetchProfile,
          staleTime: STALE_STATIC_MS,
        });
        void qc.prefetchQuery({
          queryKey: queryKeys.categories,
          queryFn: fetchCategories,
          staleTime: STALE_STATIC_MS,
        });
      }
    },
    [qc],
  );
}

// ============================================================================
// OPTIMISTIC TRANSACTION HELPERS
// ============================================================================

type TxEffectLike = Pick<
  TransactionInput,
  "type" | "amount" | "account_id" | "to_account_id" | "category_id" | "date"
>;

interface OptimisticTxSnapshot {
  prevDashboard?: DashboardData;
  prevAccounts?: Account[];
  prevBudgets?: BudgetsQueryData;
  prevTxQueries: [readonly unknown[], unknown][];
}

function buildBalanceDeltaMap(
  prev: TxEffectLike | null,
  next: TxEffectLike | null,
): Map<string, number> {
  const deltas = new Map<string, number>();
  const add = (id: string | null | undefined, delta: number) => {
    if (!id) return;
    deltas.set(id, Math.round(((deltas.get(id) ?? 0) + delta) * 100) / 100);
  };
  const apply = (eff: TxEffectLike | null, sign: 1 | -1) => {
    if (!eff) return;
    const amt = Math.round(eff.amount) * sign;
    if (eff.type === "income") {
      add(eff.account_id, amt);
    } else if (eff.type === "expense") {
      add(eff.account_id, -amt);
    } else if (eff.type === "transfer") {
      add(eff.account_id, -amt);
      add(eff.to_account_id, amt);
    }
  };
  apply(prev, -1);
  apply(next, 1);
  return deltas;
}

function findCachedTransactionById(
  qc: ReturnType<typeof useQueryClient>,
  id: string,
): TransactionWithRelations | null {
  const dash = qc.getQueryData<DashboardData>(queryKeys.dashboard);
  const inDash = dash?.recent_transactions.find((t) => t.id === id);
  if (inDash) return inDash;

  for (const [, data] of qc.getQueriesData({ queryKey: ["transactions"] })) {
    if (!data || typeof data !== "object") continue;
    if ("pages" in data && Array.isArray((data as InfiniteData<TransactionsPageData>).pages)) {
      for (const page of (data as InfiniteData<TransactionsPageData>).pages) {
        const hit = page.items.find((t) => t.id === id);
        if (hit) return hit;
      }
    } else if ("items" in data && Array.isArray((data as TransactionsPageData).items)) {
      const hit = (data as TransactionsPageData).items.find((t) => t.id === id);
      if (hit) return hit;
    }
  }
  return null;
}

function buildOptimisticTransaction(
  qc: ReturnType<typeof useQueryClient>,
  id: string,
  input: TransactionInput,
  base?: TransactionWithRelations | null,
): TransactionWithRelations {
  const accounts =
    qc.getQueryData<Account[]>(queryKeys.accounts) ??
    qc.getQueryData<DashboardData>(queryKeys.dashboard)?.accounts ??
    [];
  const categories = qc.getQueryData<Category[]>(queryKeys.categories) ?? [];

  const srcAcc = accounts.find((a) => a.id === input.account_id);
  const dstAcc =
    input.type === "transfer" && input.to_account_id
      ? accounts.find((a) => a.id === input.to_account_id)
      : null;
  const cat =
    input.type !== "transfer" && input.category_id
      ? categories.find((c) => c.id === input.category_id)
      : null;

  return {
    id,
    user_id: base?.user_id ?? "optimistic",
    account_id: input.account_id,
    to_account_id: input.type === "transfer" ? (input.to_account_id ?? null) : null,
    category_id: input.type === "transfer" ? null : (input.category_id ?? null),
    amount: Math.round(input.amount),
    type: input.type,
    date: input.date,
    note: input.note?.trim() || null,
    created_at: base?.created_at ?? new Date().toISOString(),
    account: srcAcc
      ? {
          id: srcAcc.id,
          name: srcAcc.name,
          icon_name: srcAcc.icon_name,
          color: srcAcc.color,
        }
      : (base?.account ?? null),
    to_account:
      input.type === "transfer"
        ? dstAcc
          ? { id: dstAcc.id, name: dstAcc.name }
          : (base?.to_account ?? null)
        : null,
    category:
      input.type !== "transfer"
        ? cat
          ? {
              id: cat.id,
              name: cat.name,
              icon_name: cat.icon_name,
              type: cat.type,
              expense_nature: cat.expense_nature,
            }
          : (base?.category ?? null)
        : null,
  };
}

function isDateInPeriod(date: string, start?: string, end?: string): boolean {
  if (!start || !end) return true;
  return date >= start && date <= end;
}

function applyOptimisticCaches(
  qc: ReturnType<typeof useQueryClient>,
  prevTx: TransactionWithRelations | null,
  nextTx: TransactionWithRelations | null,
) {
  const deltas = buildBalanceDeltaMap(prevTx, nextTx);

  // 1. Update queryKeys.accounts
  qc.setQueryData<Account[]>(queryKeys.accounts, (old) => {
    if (!old) return old;
    return old.map((acc) => {
      const d = deltas.get(acc.id);
      return d ? { ...acc, balance: Math.round((acc.balance + d) * 100) / 100 } : acc;
    });
  });

  // 2. Update queryKeys.dashboard
  qc.setQueryData<DashboardData>(queryKeys.dashboard, (old) => {
    if (!old) return old;
    const updatedAccounts = old.accounts.map((acc) => {
      const d = deltas.get(acc.id);
      return d ? { ...acc, balance: Math.round((acc.balance + d) * 100) / 100 } : acc;
    });
    const totalBalance = updatedAccounts.reduce((s, a) => s + a.balance, 0);

    let monthIncome = old.month_income;
    let monthExpense = old.month_expense;
    let allIncome = old.all_income;
    let allExpense = old.all_expense;

    if (prevTx) {
      if (prevTx.type === "income") {
        allIncome = Math.max(0, allIncome - prevTx.amount);
        if (isDateInPeriod(prevTx.date, old.period_start, old.period_end)) {
          monthIncome = Math.max(0, monthIncome - prevTx.amount);
        }
      } else if (prevTx.type === "expense") {
        allExpense = Math.max(0, allExpense - prevTx.amount);
        if (isDateInPeriod(prevTx.date, old.period_start, old.period_end)) {
          monthExpense = Math.max(0, monthExpense - prevTx.amount);
        }
      }
    }
    if (nextTx) {
      if (nextTx.type === "income") {
        allIncome += nextTx.amount;
        if (isDateInPeriod(nextTx.date, old.period_start, old.period_end)) {
          monthIncome += nextTx.amount;
        }
      } else if (nextTx.type === "expense") {
        allExpense += nextTx.amount;
        if (isDateInPeriod(nextTx.date, old.period_start, old.period_end)) {
          monthExpense += nextTx.amount;
        }
      }
    }

    let recent = [...old.recent_transactions];
    if (prevTx && !nextTx) {
      recent = recent.filter((t) => t.id !== prevTx.id);
    } else if (prevTx && nextTx) {
      recent = recent.map((t) => (t.id === prevTx.id ? nextTx : t));
    } else if (!prevTx && nextTx) {
      recent = [nextTx, ...recent]
        .sort((a, b) => (a.date === b.date ? 0 : a.date > b.date ? -1 : 1))
        .slice(0, 5);
    }

    const updatedBudgets = old.budgets.map((b) => {
      let spent = b.spent;
      if (
        prevTx?.type === "expense" &&
        prevTx.category_id === b.category_id &&
        isDateInPeriod(prevTx.date, old.period_start, old.period_end)
      ) {
        spent = Math.max(0, spent - prevTx.amount);
      }
      if (
        nextTx?.type === "expense" &&
        nextTx.category_id === b.category_id &&
        isDateInPeriod(nextTx.date, old.period_start, old.period_end)
      ) {
        spent += nextTx.amount;
      }
      return spent === b.spent ? b : { ...b, spent };
    });

    return {
      ...old,
      accounts: updatedAccounts,
      total_balance: totalBalance,
      month_income: monthIncome,
      month_expense: monthExpense,
      all_income: allIncome,
      all_expense: allExpense,
      recent_transactions: recent,
      budgets: updatedBudgets,
    };
  });

  // 3. Update queryKeys.budgets
  qc.setQueryData<BudgetsQueryData>(queryKeys.budgets, (old) => {
    if (!old) return old;
    const pStart = old.meta?.period_start;
    const pEnd = old.meta?.period_end;
    return {
      ...old,
      items: old.items.map((b) => {
        let spent = b.spent;
        if (
          prevTx?.type === "expense" &&
          prevTx.category_id === b.category_id &&
          isDateInPeriod(prevTx.date, pStart, pEnd)
        ) {
          spent = Math.max(0, spent - prevTx.amount);
        }
        if (
          nextTx?.type === "expense" &&
          nextTx.category_id === b.category_id &&
          isDateInPeriod(nextTx.date, pStart, pEnd)
        ) {
          spent += nextTx.amount;
        }
        return spent === b.spent ? b : { ...b, spent };
      }),
    };
  });
}

function txMatchesFilters(
  tx: TransactionWithRelations,
  rawFilters: unknown,
  meta?: TransactionsMeta,
): boolean {
  if (!rawFilters || typeof rawFilters !== "object") return true;
  const f = rawFilters as TransactionFilters;
  if (f.type && tx.type !== f.type) return false;
  if (
    f.account_id &&
    tx.account_id !== f.account_id &&
    tx.to_account_id !== f.account_id
  ) {
    return false;
  }
  if (f.category_id && tx.category_id !== f.category_id) return false;
  if (f.q) {
    const needle = f.q.toLowerCase();
    const hay = [
      tx.note ?? "",
      tx.category?.name ?? "",
      tx.account?.name ?? "",
      tx.to_account?.name ?? "",
    ]
      .join(" ")
      .toLowerCase();
    if (!hay.includes(needle)) return false;
  }
  if (
    (f.range === "month" || !f.range) &&
    meta?.period_start &&
    meta?.period_end &&
    !isDateInPeriod(tx.date, meta.period_start, meta.period_end)
  ) {
    return false;
  }
  return true;
}

function updateTransactionListsOptimistically(
  qc: ReturnType<typeof useQueryClient>,
  prevTx: TransactionWithRelations | null,
  nextTx: TransactionWithRelations | null,
) {
  const queries = qc.getQueriesData({ queryKey: ["transactions"] });

  for (const [key, data] of queries) {
    if (!data || typeof data !== "object") continue;
    const filterArg = Array.isArray(key) ? key[2] : undefined;

    if ("pages" in data && Array.isArray((data as InfiniteData<TransactionsPageData>).pages)) {
      const inf = data as InfiniteData<TransactionsPageData>;
      if (inf.pages.length === 0) continue;
      const firstMeta = inf.pages[0]?.meta;
      const nextMatches = nextTx ? txMatchesFilters(nextTx, filterArg, firstMeta) : false;
      const prevExisted = prevTx
        ? inf.pages.some((p) => p.items.some((t) => t.id === prevTx.id))
        : false;

      let deltaTotal = 0;
      let deltaInc = 0;
      let deltaExp = 0;
      if (prevExisted && prevTx) {
        deltaTotal -= 1;
        if (prevTx.type === "income") deltaInc -= prevTx.amount;
        if (prevTx.type === "expense") deltaExp -= prevTx.amount;
      }
      if (nextMatches && nextTx) {
        deltaTotal += 1;
        if (nextTx.type === "income") deltaInc += nextTx.amount;
        if (nextTx.type === "expense") deltaExp += nextTx.amount;
      }

      const nextPages = inf.pages.map((page, idx) => {
        let items = page.items;
        if (prevTx && !nextTx) {
          items = items.filter((t) => t.id !== prevTx.id);
        } else if (prevTx && nextTx) {
          if (nextMatches) {
            items = items.map((t) => (t.id === prevTx.id ? nextTx : t));
          } else {
            items = items.filter((t) => t.id !== prevTx.id);
          }
        } else if (!prevTx && nextTx && idx === 0 && nextMatches) {
          items = [nextTx, ...items].sort((a, b) =>
            a.date === b.date ? 0 : a.date > b.date ? -1 : 1,
          );
        }

        const updatedMeta = page.meta
          ? {
              ...page.meta,
              total: Math.max(0, page.meta.total + deltaTotal),
              total_income:
                page.meta.total_income !== undefined
                  ? Math.max(0, page.meta.total_income + deltaInc)
                  : undefined,
              total_expense:
                page.meta.total_expense !== undefined
                  ? Math.max(0, page.meta.total_expense + deltaExp)
                  : undefined,
            }
          : page.meta;

        return { ...page, items, meta: updatedMeta };
      });

      qc.setQueryData(key, { ...inf, pages: nextPages });
    } else if ("items" in data && Array.isArray((data as TransactionsPageData).items)) {
      const page = data as TransactionsPageData;
      const nextMatches = nextTx ? txMatchesFilters(nextTx, filterArg, page.meta) : false;
      let items = page.items;
      if (prevTx && !nextTx) {
        items = items.filter((t) => t.id !== prevTx.id);
      } else if (prevTx && nextTx) {
        items = nextMatches
          ? items.map((t) => (t.id === prevTx.id ? nextTx : t))
          : items.filter((t) => t.id !== prevTx.id);
      } else if (!prevTx && nextTx && nextMatches) {
        items = [nextTx, ...items].sort((a, b) =>
          a.date === b.date ? 0 : a.date > b.date ? -1 : 1,
        );
      }
      qc.setQueryData(key, { ...page, items });
    }
  }
}

async function snapshotBeforeTxMutation(
  qc: ReturnType<typeof useQueryClient>,
): Promise<OptimisticTxSnapshot> {
  await Promise.all([
    qc.cancelQueries({ queryKey: ["transactions"] }),
    qc.cancelQueries({ queryKey: queryKeys.dashboard }),
    qc.cancelQueries({ queryKey: queryKeys.accounts }),
    qc.cancelQueries({ queryKey: queryKeys.budgets }),
  ]);

  return {
    prevDashboard: qc.getQueryData<DashboardData>(queryKeys.dashboard),
    prevAccounts: qc.getQueryData<Account[]>(queryKeys.accounts),
    prevBudgets: qc.getQueryData<BudgetsQueryData>(queryKeys.budgets),
    prevTxQueries: qc.getQueriesData({ queryKey: ["transactions"] }),
  };
}

function rollbackTxMutation(
  qc: ReturnType<typeof useQueryClient>,
  snapshot?: OptimisticTxSnapshot,
) {
  if (!snapshot) return;
  if (snapshot.prevDashboard !== undefined) {
    qc.setQueryData(queryKeys.dashboard, snapshot.prevDashboard);
  }
  if (snapshot.prevAccounts !== undefined) {
    qc.setQueryData(queryKeys.accounts, snapshot.prevAccounts);
  }
  if (snapshot.prevBudgets !== undefined) {
    qc.setQueryData(queryKeys.budgets, snapshot.prevBudgets);
  }
  for (const [key, data] of snapshot.prevTxQueries) {
    qc.setQueryData(key, data);
  }
}

function invalidateAfterTxMutation(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["transactions"] });
  void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
  void qc.invalidateQueries({ queryKey: queryKeys.accounts });
  void qc.invalidateQueries({ queryKey: queryKeys.budgets });
}

// ============================================================================
// MUTATIONS
// ============================================================================

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AccountInput) => createAccount(input),
    onSuccess: (acc) => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      emitActivityNotification({
        title: `Dompet ${acc.name} ditambahkan`,
        message: `Saldo awal ${formatIDR(acc.balance)} siap digunakan.`,
        tone: "success",
        href: "/accounts",
      });
    },
  });
}

export function useUpdateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Omit<AccountInput, "balance">;
    }) => updateAccount(id, input),
    onSuccess: (acc) => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      emitActivityNotification({
        title: `Dompet ${acc.name} diperbarui`,
        message: "Informasi sumber dana berhasil disimpan.",
        tone: "success",
        href: "/accounts",
      });
    },
  });
}

export function useArchiveAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => archiveAccount(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      emitActivityNotification({
        title: "Dompet diarsipkan",
        message:
          "Dompet disembunyikan dari daftar aktif tanpa menghapus riwayat transaksi.",
        tone: "info",
        href: "/accounts",
      });
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAccount(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      emitActivityNotification({
        title: "Dompet dihapus",
        message: "Sumber dana dan riwayat terkait telah diperbarui.",
        tone: "info",
        href: "/accounts",
      });
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TransactionInput) => createTransaction(input),
    onMutate: async (input) => {
      const snapshot = await snapshotBeforeTxMutation(qc);
      const optimisticTx = buildOptimisticTransaction(
        qc,
        `optimistic-${Date.now()}`,
        input,
      );
      applyOptimisticCaches(qc, null, optimisticTx);
      updateTransactionListsOptimistically(qc, null, optimisticTx);
      return snapshot;
    },
    onError: (_err, _vars, snapshot) => {
      rollbackTxMutation(qc, snapshot);
    },
    onSuccess: (tx) => {
      const kind =
        tx.type === "income"
          ? "Pemasukan"
          : tx.type === "expense"
            ? "Pengeluaran"
            : "Transfer";
      const target =
        tx.type === "transfer"
          ? `${tx.account?.name ?? "Dompet"} → ${tx.to_account?.name ?? "Tujuan"}`
          : (tx.category?.name ?? tx.account?.name ?? "Transaksi");
      emitActivityNotification({
        id: `sync-tx-${tx.id}`,
        title: `${kind} dicatat`,
        message: `${target} · ${formatIDR(tx.amount)}`,
        tone: "success",
        href: "/transactions",
      });
    },
    onSettled: () => {
      invalidateAfterTxMutation(qc);
    },
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) =>
      updateTransaction(id, input),
    onMutate: async ({ id, input }) => {
      const snapshot = await snapshotBeforeTxMutation(qc);
      const existing = findCachedTransactionById(qc, id);
      const optimisticTx = buildOptimisticTransaction(qc, id, input, existing);
      if (existing) {
        applyOptimisticCaches(qc, existing, optimisticTx);
      }
      updateTransactionListsOptimistically(qc, existing, optimisticTx);
      return snapshot;
    },
    onError: (_err, _vars, snapshot) => {
      rollbackTxMutation(qc, snapshot);
    },
    onSuccess: (tx) => {
      const target =
        tx.type === "transfer"
          ? "Transfer"
          : (tx.category?.name ?? tx.account?.name ?? "Transaksi");
      emitActivityNotification({
        title: "Transaksi diperbarui",
        message: `${target} · ${formatIDR(tx.amount)}`,
        tone: "success",
        href: "/transactions",
      });
    },
    onSettled: () => {
      invalidateAfterTxMutation(qc);
    },
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onMutate: async (id) => {
      const snapshot = await snapshotBeforeTxMutation(qc);
      const existing = findCachedTransactionById(qc, id);
      if (existing) {
        applyOptimisticCaches(qc, existing, null);
        updateTransactionListsOptimistically(qc, existing, null);
      }
      return snapshot;
    },
    onError: (_err, _vars, snapshot) => {
      rollbackTxMutation(qc, snapshot);
    },
    onSuccess: () => {
      emitActivityNotification({
        title: "Transaksi dihapus",
        message: "Saldo dompet dan rekap periode telah disesuaikan.",
        tone: "info",
        href: "/transactions",
      });
    },
    onSettled: () => {
      invalidateAfterTxMutation(qc);
    },
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BudgetInput) => createBudget(input),
    onSuccess: (budget) => {
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      emitActivityNotification({
        title: "Anggaran ditambahkan",
        message: `Batas pengeluaran diatur ke ${formatIDR(budget.limit_amount)}.`,
        tone: "success",
        href: "/budgets",
      });
    },
  });
}

export function useUpdateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, limit_amount }: { id: string; limit_amount: number }) =>
      updateBudget(id, limit_amount),
    onSuccess: (budget) => {
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      emitActivityNotification({
        title: "Anggaran diperbarui",
        message: `Batas baru ${formatIDR(budget.limit_amount)} aktif.`,
        tone: "success",
        href: "/budgets",
      });
    },
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBudget(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      emitActivityNotification({
        title: "Anggaran dihapus",
        message: "Batas anggaran kategori tersebut dihapus.",
        tone: "info",
        href: "/budgets",
      });
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryInput) => createCategory(input),
    onSuccess: (cat) => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      emitActivityNotification({
        title: `Kategori ${cat.name} ditambahkan`,
        message:
          cat.type === "expense"
            ? "Tersedia untuk pengeluaran dan anggaran."
            : "Tersedia untuk pencatatan pemasukan.",
        tone: "success",
        href: "/settings?tab=categories",
      });
    },
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CategoryInput }) =>
      updateCategory(id, input),
    onSuccess: (cat) => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      emitActivityNotification({
        title: `Kategori ${cat.name} diperbarui`,
        message: "Perubahan kategori langsung diterapkan.",
        tone: "success",
        href: "/settings?tab=categories",
      });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      emitActivityNotification({
        title: "Kategori dihapus",
        message: "Daftar kategori transaksi telah diperbarui.",
        tone: "info",
        href: "/settings?tab=categories",
      });
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProfileInput) => {
      const updated = await updateProfile(input);
      // Keep Supabase Auth user_metadata in sync (best-effort)
      try {
        await supabase.auth.updateUser({
          data: { full_name: input.full_name ?? "" },
        });
      } catch {
        // Non-fatal: primary profile update on backend already succeeded.
      }
      return updated;
    },
    onSuccess: (prof) => {
      void qc.invalidateQueries({ queryKey: queryKeys.profile });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: queryKeys.budgets });
      emitActivityNotification({
        title: "Profil & siklus diperbarui",
        message: `Reset rekap bulanan setiap tanggal ${prof.cycle_start_day}.`,
        tone: "success",
        href: "/settings",
      });
    },
  });
}
