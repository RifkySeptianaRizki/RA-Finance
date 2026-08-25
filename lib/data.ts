import { createClient } from "@/utils/supabase/server";
import type {
  Account,
  Category,
  TransactionWithRelations,
  Budget,
} from "@/types/database";
import { startOfMonthISO, startOfNextMonthISO, todayISO } from "@/lib/format";

/**
 * Server-side data access. These helpers run in Server Components / Server
 * Actions and rely on RLS to scope every query to the signed-in user.
 *
 * Postgres `numeric` columns are returned as strings by PostgREST to preserve
 * precision, so we coerce money fields to `number` here — the rest of the app
 * can then trust the types.
 */

// Embed hints disambiguate the two account FKs on `transactions`.
const TX_SELECT =
  "*, category:categories(id,name,icon_name,type), account:accounts!account_id(id,name,icon_name,color), to_account:accounts!to_account_id(id,name)";

export async function getUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getAccounts(): Promise<Account[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("accounts")
    .select("*")
    .order("created_at", { ascending: true });
  return (data ?? []).map((a) => ({ ...a, balance: Number(a.balance) }));
}

export async function getCategories(): Promise<Category[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("type", { ascending: true })
    .order("name", { ascending: true });
  return data ?? [];
}

export async function getTransactions(opts: {
  limit?: number;
  currentMonthOnly?: boolean;
} = {}): Promise<TransactionWithRelations[]> {
  const supabase = createClient();
  let query = supabase
    .from("transactions")
    .select(TX_SELECT)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (opts.currentMonthOnly) {
    query = query
      .gte("date", startOfMonthISO())
      .lt("date", startOfNextMonthISO());
  }
  if (opts.limit) query = query.limit(opts.limit);

  const { data } = await query;
  return ((data ?? []) as unknown as TransactionWithRelations[]).map((t) => ({
    ...t,
    amount: Number(t.amount),
  }));
}

export type DashboardData = {
  accounts: Account[];
  totalBalance: number;
  monthIncome: number;
  monthExpense: number;
  allIncome: number;
  allExpense: number;
  series: { date: string; income: number; expense: number; net: number }[];
};

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = createClient();
  const accounts = await getAccounts();
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);

  // Fetch all transactions for all-time income and expense calculation
  const { data: allTxs } = await supabase
    .from("transactions")
    .select("amount,type");

  let allIncome = 0;
  let allExpense = 0;
  for (const t of allTxs ?? []) {
    const amt = Number(t.amount);
    if (t.type === "income") allIncome += amt;
    else if (t.type === "expense") allExpense += amt;
  }

  // Last 14 days window for the cash-flow chart + current-month totals.
  const DAYS = 14;
  const start = new Date();
  start.setDate(start.getDate() - (DAYS - 1));
  const startStr = isoOf(start);

  const { data: txs } = await supabase
    .from("transactions")
    .select("amount,type,date")
    .gte("date", startStr)
    .order("date", { ascending: true });

  const rows = (txs ?? []).map((t) => ({
    amount: Number(t.amount),
    type: t.type as string,
    date: t.date as string,
  }));

  // Build a continuous daily series so the chart has no gaps.
  const series: DashboardData["series"] = [];
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = isoOf(d);
    const dayRows = rows.filter((r) => r.date === iso);
    const income = sumBy(dayRows, "income");
    const expense = sumBy(dayRows, "expense");
    series.push({ date: iso, income, expense, net: income - expense });
  }

  const monthStart = startOfMonthISO();
  let monthIncome = 0;
  let monthExpense = 0;
  for (const r of rows) {
    if (r.date < monthStart) continue;
    if (r.type === "income") monthIncome += r.amount;
    else if (r.type === "expense") monthExpense += r.amount;
  }

  return { accounts, totalBalance, monthIncome, monthExpense, allIncome, allExpense, series };
}

/**
 * Number of transactions touching each account (as source or destination).
 * Used by the accounts page to warn before a destructive delete.
 */
export async function getAccountTxCounts(): Promise<Record<string, number>> {
  const supabase = createClient();
  const { data } = await supabase
    .from("transactions")
    .select("account_id,to_account_id");

  const counts: Record<string, number> = {};
  for (const t of data ?? []) {
    if (t.account_id) counts[t.account_id] = (counts[t.account_id] ?? 0) + 1;
    if (t.to_account_id)
      counts[t.to_account_id] = (counts[t.to_account_id] ?? 0) + 1;
  }
  return counts;
}

export type BudgetWithSpend = Budget & {
  category: Pick<Category, "id" | "name" | "icon_name" | "type"> | null;
  spent: number;
};

export async function getBudgetsWithSpend(): Promise<BudgetWithSpend[]> {
  const supabase = createClient();
  const { data: budgets } = await supabase
    .from("budgets")
    .select("*, category:categories(id,name,icon_name,type)")
    .order("created_at", { ascending: true });

  const { data: txs } = await supabase
    .from("transactions")
    .select("amount,category_id")
    .eq("type", "expense")
    .gte("date", startOfMonthISO())
    .lt("date", startOfNextMonthISO());

  const spendByCat = new Map<string, number>();
  for (const t of txs ?? []) {
    if (!t.category_id) continue;
    spendByCat.set(
      t.category_id,
      (spendByCat.get(t.category_id) ?? 0) + Number(t.amount),
    );
  }

  return ((budgets ?? []) as unknown as BudgetWithSpend[]).map((b) => ({
    ...b,
    limit_amount: Number(b.limit_amount),
    spent: spendByCat.get(b.category_id) ?? 0,
  }));
}

// --- helpers ---------------------------------------------------------------

function isoOf(d: Date): string {
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
}

function sumBy(
  rows: { amount: number; type: string }[],
  type: "income" | "expense",
): number {
  return rows.reduce((s, r) => (r.type === type ? s + r.amount : s), 0);
}

// Re-exported for convenience where a "today" default is needed.
export { todayISO };
