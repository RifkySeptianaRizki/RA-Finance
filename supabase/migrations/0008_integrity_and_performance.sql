-- ============================================================================
-- M-Finance (RA-Finance) — Integrity, Wallet Archival & Performance Migration
-- Safe & idempotent on top of 0001..0007 migrations.
--
-- Includes:
-- 1. Fix UPDATE trigger bug in handle_transaction_balance() using IS DISTINCT FROM
--    and allow credit card ('credit') accounts to carry negative/utilized balances
--    while keeping strict P0001 non-negative guard for all non-credit wallets.
-- 2. Add is_archived column & composite index on public.accounts.
-- 3. Add keyset pagination index & optional pg_trgm GIN index on transactions.note.
-- 4. Refresh planner statistics with ANALYZE.
-- ============================================================================

-- 1. Wallet archival support & active wallet index
ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS accounts_user_active_created_idx
  ON public.accounts (user_id, is_archived, created_at ASC);

-- 2. Keyset (cursor) pagination composite index on public.transactions
CREATE INDEX IF NOT EXISTS transactions_user_keyset_idx
  ON public.transactions (user_id, date DESC, created_at DESC, id DESC);

-- 3. Optional fast trigram search index on transactions.note (safe fallback if extension is restricted)
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  EXECUTE 'CREATE INDEX IF NOT EXISTS transactions_note_trgm_idx ON public.transactions USING gin (note gin_trgm_ops)';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Skipping pg_trgm index creation: %', SQLERRM;
END;
$$;

-- 4. Fix anti-negative balance check & UPDATE trigger account comparison
CREATE OR REPLACE FUNCTION public.assert_non_negative_if_reduced(
  p_account_id uuid,
  p_net_delta numeric
) RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_bal  numeric;
  v_type text;
BEGIN
  IF p_account_id IS NULL OR p_net_delta >= 0 THEN
    RETURN;
  END IF;

  SELECT balance, type
    INTO v_bal, v_type
    FROM public.accounts
   WHERE id = p_account_id;

  -- Allow 'credit' (Kartu Kredit) accounts to carry utilized/negative balance;
  -- enforce strict non-negative balance (P0001) on cash, bank, ewallet, savings, other.
  IF COALESCE(v_type, 'other') <> 'credit' AND COALESCE(v_bal, 0) < 0 THEN
    RAISE EXCEPTION 'Saldo dompet tidak mencukupi (tidak boleh minus).'
      USING ERRCODE = 'P0001';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_transaction_balance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_delta_old_acc numeric := 0;
  v_delta_old_to  numeric := 0;
  v_delta_new_acc numeric := 0;
  v_delta_new_to  numeric := 0;
BEGIN
  IF (tg_op = 'INSERT') THEN
    PERFORM public.apply_balance(new.type, new.account_id, new.to_account_id, new.amount, 1);
    IF new.type IN ('expense', 'transfer') THEN
      PERFORM public.assert_non_negative_if_reduced(new.account_id, -new.amount);
    END IF;
    RETURN new;
  ELSIF (tg_op = 'DELETE') THEN
    PERFORM public.apply_balance(old.type, old.account_id, old.to_account_id, old.amount, -1);
    IF old.type = 'income' THEN
      PERFORM public.assert_non_negative_if_reduced(old.account_id, -old.amount);
    ELSIF old.type = 'transfer' THEN
      PERFORM public.assert_non_negative_if_reduced(old.to_account_id, -old.amount);
    END IF;
    RETURN old;
  ELSIF (tg_op = 'UPDATE') THEN
    PERFORM public.apply_balance(old.type, old.account_id, old.to_account_id, old.amount, -1);
    PERFORM public.apply_balance(new.type, new.account_id, new.to_account_id, new.amount, 1);

    -- Compute reversed effect on old accounts
    IF old.type = 'income' THEN
      v_delta_old_acc := v_delta_old_acc - old.amount;
    ELSIF old.type = 'expense' THEN
      v_delta_old_acc := v_delta_old_acc + old.amount;
    ELSIF old.type = 'transfer' THEN
      v_delta_old_acc := v_delta_old_acc + old.amount;
      v_delta_old_to := v_delta_old_to - old.amount;
    END IF;

    -- Fold new source account effect onto matching old bucket or distinct new bucket
    IF new.account_id = old.account_id THEN
      IF new.type = 'income' THEN
        v_delta_old_acc := v_delta_old_acc + new.amount;
      ELSE
        v_delta_old_acc := v_delta_old_acc - new.amount;
      END IF;
    ELSIF old.to_account_id IS NOT NULL AND new.account_id = old.to_account_id THEN
      IF new.type = 'income' THEN
        v_delta_old_to := v_delta_old_to + new.amount;
      ELSE
        v_delta_old_to := v_delta_old_to - new.amount;
      END IF;
    ELSE
      IF new.type = 'income' THEN
        v_delta_new_acc := new.amount;
      ELSE
        v_delta_new_acc := -new.amount;
      END IF;
    END IF;

    -- Fold new destination account effect (for transfers)
    IF new.type = 'transfer' AND new.to_account_id IS NOT NULL THEN
      IF new.to_account_id = old.account_id THEN
        v_delta_old_acc := v_delta_old_acc + new.amount;
      ELSIF old.to_account_id IS NOT NULL AND new.to_account_id = old.to_account_id THEN
        v_delta_old_to := v_delta_old_to + new.amount;
      ELSE
        v_delta_new_to := new.amount;
      END IF;
    END IF;

    PERFORM public.assert_non_negative_if_reduced(old.account_id, v_delta_old_acc);
    PERFORM public.assert_non_negative_if_reduced(old.to_account_id, v_delta_old_to);

    IF new.account_id IS DISTINCT FROM old.account_id
       AND new.account_id IS DISTINCT FROM old.to_account_id THEN
      PERFORM public.assert_non_negative_if_reduced(new.account_id, v_delta_new_acc);
    END IF;

    IF new.to_account_id IS NOT NULL
       AND new.to_account_id IS DISTINCT FROM old.account_id
       AND new.to_account_id IS DISTINCT FROM old.to_account_id THEN
      PERFORM public.assert_non_negative_if_reduced(new.to_account_id, v_delta_new_to);
    END IF;

    RETURN new;
  END IF;
  RETURN NULL;
END;
$$;

-- 5. Refresh planner statistics
ANALYZE public.accounts;
ANALYZE public.categories;
ANALYZE public.transactions;
ANALYZE public.budgets;
ANALYZE public.profiles;
