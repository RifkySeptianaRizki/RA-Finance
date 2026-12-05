-- ============================================================================
-- M-Finance (RA-Finance) — Performance Indexes Migration
-- Run this in Supabase Dashboard > SQL Editor > New query.
-- Safe and idempotent to execute repeatedly (CREATE INDEX IF NOT EXISTS).
-- ============================================================================

-- Transactions: list & recent transactions ordered by date DESC, created_at DESC
CREATE INDEX IF NOT EXISTS transactions_user_date_created_idx
  ON public.transactions (user_id, date DESC, created_at DESC);

-- Transactions: filter by source account and date window
CREATE INDEX IF NOT EXISTS transactions_user_account_date_idx
  ON public.transactions (user_id, account_id, date DESC);

-- Transactions: partial index for transfer destination account filters
CREATE INDEX IF NOT EXISTS transactions_user_to_account_date_idx
  ON public.transactions (user_id, to_account_id, date DESC)
  WHERE to_account_id IS NOT NULL;

-- Transactions: budget spend aggregation & category filter per period
CREATE INDEX IF NOT EXISTS transactions_user_category_date_idx
  ON public.transactions (user_id, category_id, date DESC);

-- Transactions: fast income vs expense aggregation per cycle window
CREATE INDEX IF NOT EXISTS transactions_user_type_date_idx
  ON public.transactions (user_id, type, date DESC);

-- Accounts: ordered wallet list & balance summary per user
CREATE INDEX IF NOT EXISTS accounts_user_created_idx
  ON public.accounts (user_id, created_at ASC);

-- Budgets: composite lookup/join per user and category + default list sort
CREATE INDEX IF NOT EXISTS budgets_user_category_idx
  ON public.budgets (user_id, category_id);

CREATE INDEX IF NOT EXISTS budgets_user_created_idx
  ON public.budgets (user_id, created_at ASC);

-- Categories: list ordered by (type, name) per user
CREATE INDEX IF NOT EXISTS categories_user_type_idx
  ON public.categories (user_id, type, name ASC);

-- Refresh PostgreSQL planner statistics immediately without touching system catalogs
ANALYZE public.transactions;
ANALYZE public.accounts;
ANALYZE public.budgets;
ANALYZE public.categories;
