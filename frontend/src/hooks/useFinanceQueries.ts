import { useMemo } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Account, BudgetWithSpend } from "@/types/database";
import { fetchDashboard } from "@/api/dashboard";
import {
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

export const queryKeys = {
  dashboard: ["dashboard"] as const,
  accounts: ["accounts"] as const,
  transactions: (filters?: TransactionFilters) =>
    ["transactions", filters ?? {}] as const,
  budgets: ["budgets"] as const,
  categories: ["categories"] as const,
  profile: ["profile"] as const,
};

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: fetchDashboard,
    staleTime: 1000 * 10,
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
    staleTime: 1000 * 10,
    enabled: needsDashboard,
  });

  const resolvedAccounts = accounts ?? dashboard?.accounts ?? EMPTY_ACCOUNTS;
  const resolvedBudgets = budgets ?? dashboard?.budgets ?? EMPTY_BUDGETS;

  return useMemo(
    () => computeUnallocatedBalance(resolvedAccounts, resolvedBudgets),
    [resolvedAccounts, resolvedBudgets],
  );
}

export function useAccounts() {
  return useQuery({
    queryKey: queryKeys.accounts,
    queryFn: fetchAccounts,
    staleTime: 1000 * 10,
  });
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: queryKeys.transactions(filters),
    queryFn: () => fetchTransactions(filters),
    staleTime: 1000 * 10,
    placeholderData: keepPreviousData,
  });
}

export function useBudgets() {
  return useQuery({
    queryKey: queryKeys.budgets,
    queryFn: fetchBudgets,
    staleTime: 1000 * 10,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
    staleTime: 1000 * 30,
  });
}

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: fetchProfile,
    staleTime: 1000 * 30,
  });
}

// --- Mutations with automatic cache invalidation ---

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AccountInput) => createAccount(input),
    onSuccess: (acc) => {
      qc.invalidateQueries({ queryKey: queryKeys.accounts });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ["transactions"] });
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
      qc.invalidateQueries({ queryKey: queryKeys.accounts });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      emitActivityNotification({
        title: `Dompet ${acc.name} diperbarui`,
        message: "Informasi sumber dana berhasil disimpan.",
        tone: "success",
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
      qc.invalidateQueries({ queryKey: queryKeys.accounts });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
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
    onSuccess: (tx) => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: queryKeys.accounts });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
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
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) =>
      updateTransaction(id, input),
    onSuccess: (tx) => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: queryKeys.accounts });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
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
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: queryKeys.accounts });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      emitActivityNotification({
        title: "Transaksi dihapus",
        message: "Saldo dompet dan rekap periode telah disesuaikan.",
        tone: "info",
        href: "/transactions",
      });
    },
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BudgetInput) => createBudget(input),
    onSuccess: (budget) => {
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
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
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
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
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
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
      qc.invalidateQueries({ queryKey: queryKeys.categories });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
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
      qc.invalidateQueries({ queryKey: queryKeys.categories });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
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
      qc.invalidateQueries({ queryKey: queryKeys.categories });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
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
      qc.invalidateQueries({ queryKey: queryKeys.profile });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      emitActivityNotification({
        title: "Profil & siklus diperbarui",
        message: `Reset rekap bulanan setiap tanggal ${prof.cycle_start_day}.`,
        tone: "success",
        href: "/settings",
      });
    },
  });
}
