-- ============================================================================
-- Add expense_nature classification to public.categories
-- Distinguishes daily spending limits ('spending_limit') from fixed bills
-- ('fixed_bill') without altering existing transaction/balance triggers.
-- ============================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS expense_nature TEXT NOT NULL DEFAULT 'spending_limit';

ALTER TABLE public.categories
  DROP CONSTRAINT IF EXISTS categories_expense_nature_check;

ALTER TABLE public.categories
  ADD CONSTRAINT categories_expense_nature_check
  CHECK (expense_nature IN ('spending_limit', 'fixed_bill'));

-- Automatically classify existing bill/installment expense categories
UPDATE public.categories
SET expense_nature = 'fixed_bill'
WHERE type = 'expense'
  AND (
    name ILIKE '%kost%'
    OR name ~* '\mkos(an)?\M'
    OR name ILIKE '%cicil%'
    OR name ILIKE '%tagihan%'
    OR name ILIKE '%listrik%'
    OR name ILIKE '%wifi%'
  );

-- Keep starter seeding aligned for newly registered users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.accounts (user_id, name, type, balance, icon_name, color)
  VALUES (new.id, 'Cash', 'cash', 0, 'wallet', '#22c55e');

  INSERT INTO public.categories (user_id, name, type, expense_nature, icon_name) VALUES
    (new.id, 'Makan & Minum',  'expense', 'spending_limit', 'utensils'),
    (new.id, 'Transportasi',   'expense', 'spending_limit', 'car'),
    (new.id, 'Belanja',        'expense', 'spending_limit', 'shopping-bag'),
    (new.id, 'Tagihan',        'expense', 'fixed_bill',     'receipt'),
    (new.id, 'Hiburan',        'expense', 'spending_limit', 'clapperboard'),
    (new.id, 'Kesehatan',      'expense', 'spending_limit', 'heart-pulse'),
    (new.id, 'Pendidikan',     'expense', 'spending_limit', 'graduation-cap'),
    (new.id, 'Lainnya',        'expense', 'spending_limit', 'ellipsis'),
    (new.id, 'Gaji',           'income',  'spending_limit', 'briefcase'),
    (new.id, 'Bonus',          'income',  'spending_limit', 'gift'),
    (new.id, 'Investasi',      'income',  'spending_limit', 'trending-up'),
    (new.id, 'Pemasukan Lain', 'income',  'spending_limit', 'circle-plus');

  RETURN new;
END;
$$;
