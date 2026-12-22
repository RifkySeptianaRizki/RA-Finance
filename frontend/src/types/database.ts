export type AccountType =
  | "cash"
  | "bank"
  | "ewallet"
  | "credit"
  | "savings"
  | "other";

export type TransactionType = "income" | "expense" | "transfer";
export type CategoryKind = "income" | "expense";
export type ExpenseNature = "spending_limit" | "fixed_bill";

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  balance: number;
  account_number: string | null;
  icon_name: string | null;
  color: string | null;
  is_archived?: boolean;
  created_at: string;
  tx_count: number;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryKind;
  expense_nature: ExpenseNature;
  icon_name: string | null;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  amount: number;
  type: TransactionType;
  date: string; // ISO date (YYYY-MM-DD)
  note: string | null;
  created_at: string;
}

export type TransactionWithRelations = Transaction & {
  category:
    | (Pick<Category, "id" | "name" | "icon_name" | "type"> & {
        expense_nature?: ExpenseNature;
      })
    | null;
  account: Pick<Account, "id" | "name" | "icon_name" | "color"> | null;
  to_account: Pick<Account, "id" | "name"> | null;
};

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  limit_amount: number;
  created_at: string;
}

export type BudgetWithSpend = Budget & {
  expense_nature?: ExpenseNature;
  category:
    | (Pick<Category, "id" | "name" | "icon_name" | "type"> & {
        expense_nature?: ExpenseNature;
      })
    | null;
  spent: number;
};

export interface DashboardSeriesPoint {
  date: string;
  income: number;
  expense: number;
  net: number;
}

export interface PeriodMeta {
  cycle_start_day: number;
  period_start: string;
  period_end: string;
}

export interface DashboardData {
  accounts: Account[];
  total_balance: number;
  month_income: number;
  month_expense: number;
  all_income: number;
  all_expense: number;
  cycle_start_day: number;
  period_start: string;
  period_end: string;
  series: DashboardSeriesPoint[];
  recent_transactions: TransactionWithRelations[];
  budgets: BudgetWithSpend[];
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  cycle_start_day: number;
  updated_at: string | null;
}

export interface TransactionsMeta {
  total: number;
  limit: number;
  offset: number;
  has_more?: boolean;
  next_cursor?: string | null;
  total_income?: number;
  total_expense?: number;
  cycle_start_day?: number;
  period_start?: string;
  period_end?: string;
}

export interface ApiSuccessResponse<T, M = undefined> {
  data: T;
  meta?: M;
}

export interface ApiErrorResponse {
  error: string;
}
