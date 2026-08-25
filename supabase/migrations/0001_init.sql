-- ============================================================================
-- M-Finance — initial schema
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor > New query).
--
-- Creates: accounts, categories, transactions, budgets
-- Adds:    Row Level Security (per-user isolation), helpful indexes,
--          automatic account-balance maintenance, and default data seeding
--          for every new user.
-- ============================================================================

-- Needed for gen_random_uuid()
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

-- Accounts / wallets (Cash, BCA, GoPay, ...)
create table if not exists public.accounts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  type       text not null default 'other'
             check (type in ('cash','bank','ewallet','credit','savings','other')),
  balance    numeric(16,2) not null default 0,
  icon_name  text,
  color      text,
  created_at timestamptz not null default now()
);

-- Categories (income / expense buckets)
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  type       text not null check (type in ('income','expense')),
  icon_name  text,
  created_at timestamptz not null default now()
);

-- Transactions (income, expense, transfer)
create table if not exists public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id    uuid not null references public.accounts (id) on delete cascade,
  to_account_id uuid references public.accounts (id) on delete cascade,
  category_id   uuid references public.categories (id) on delete set null,
  amount        numeric(16,2) not null check (amount >= 0),
  type          text not null check (type in ('income','expense','transfer')),
  date          date not null default current_date,
  note          text,
  created_at    timestamptz not null default now(),

  -- Integrity: transfers need a distinct destination and no category;
  -- income/expense must not carry a destination account.
  constraint transactions_shape_check check (
    (type = 'transfer'
      and to_account_id is not null
      and to_account_id <> account_id
      and category_id is null)
    or
    (type in ('income','expense')
      and to_account_id is null)
  )
);

-- Budgets (monthly spending limit per expense category)
create table if not exists public.budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id   uuid not null references public.categories (id) on delete cascade,
  limit_amount  numeric(16,2) not null check (limit_amount > 0),
  created_at    timestamptz not null default now(),
  unique (user_id, category_id)
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
create index if not exists accounts_user_idx        on public.accounts (user_id);
create index if not exists categories_user_idx      on public.categories (user_id);
create index if not exists transactions_user_idx    on public.transactions (user_id);
create index if not exists transactions_date_idx     on public.transactions (user_id, date desc);
create index if not exists transactions_account_idx on public.transactions (account_id);
create index if not exists transactions_category_idx on public.transactions (category_id);
create index if not exists budgets_user_idx         on public.budgets (user_id);

-- ----------------------------------------------------------------------------
-- Row Level Security — each user only ever sees/edits their own rows
-- ----------------------------------------------------------------------------
alter table public.accounts     enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets      enable row level security;

-- accounts
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select using (auth.uid() = user_id);
drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own" on public.accounts
  for insert with check (auth.uid() = user_id);
drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own" on public.accounts
  for delete using (auth.uid() = user_id);

-- categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select using (auth.uid() = user_id);
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert with check (auth.uid() = user_id);
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete using (auth.uid() = user_id);

-- transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select using (auth.uid() = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert with check (auth.uid() = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete using (auth.uid() = user_id);

-- budgets
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own" on public.budgets
  for select using (auth.uid() = user_id);
drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own" on public.budgets
  for insert with check (auth.uid() = user_id);
drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own" on public.budgets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own" on public.budgets
  for delete using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Automatic account balance maintenance
-- Keeps accounts.balance correct no matter how a transaction is created,
-- edited or deleted. Runs as the invoking user, so RLS still applies.
-- ----------------------------------------------------------------------------
create or replace function public.apply_balance(
  p_type text,
  p_account uuid,
  p_to_account uuid,
  p_amount numeric,
  p_direction int   -- +1 to apply, -1 to reverse
) returns void
language plpgsql
as $$
begin
  if p_type = 'income' then
    update public.accounts set balance = balance + (p_amount * p_direction)
      where id = p_account;
  elsif p_type = 'expense' then
    update public.accounts set balance = balance - (p_amount * p_direction)
      where id = p_account;
  elsif p_type = 'transfer' then
    update public.accounts set balance = balance - (p_amount * p_direction)
      where id = p_account;
    update public.accounts set balance = balance + (p_amount * p_direction)
      where id = p_to_account;
  end if;
end;
$$;

create or replace function public.handle_transaction_balance()
returns trigger
language plpgsql
as $$
begin
  if (tg_op = 'INSERT') then
    perform public.apply_balance(new.type, new.account_id, new.to_account_id, new.amount, 1);
    return new;
  elsif (tg_op = 'DELETE') then
    perform public.apply_balance(old.type, old.account_id, old.to_account_id, old.amount, -1);
    return old;
  elsif (tg_op = 'UPDATE') then
    -- reverse the old effect, then apply the new effect
    perform public.apply_balance(old.type, old.account_id, old.to_account_id, old.amount, -1);
    perform public.apply_balance(new.type, new.account_id, new.to_account_id, new.amount, 1);
    return new;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_transaction_balance on public.transactions;
create trigger trg_transaction_balance
  after insert or update or delete on public.transactions
  for each row execute function public.handle_transaction_balance();

-- ----------------------------------------------------------------------------
-- Seed default data for every new user (a Cash wallet + starter categories)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.accounts (user_id, name, type, balance, icon_name, color)
  values (new.id, 'Cash', 'cash', 0, 'wallet', '#22c55e');

  insert into public.categories (user_id, name, type, icon_name) values
    (new.id, 'Makan & Minum', 'expense', 'utensils'),
    (new.id, 'Transportasi',  'expense', 'car'),
    (new.id, 'Belanja',       'expense', 'shopping-bag'),
    (new.id, 'Tagihan',       'expense', 'receipt'),
    (new.id, 'Hiburan',       'expense', 'clapperboard'),
    (new.id, 'Kesehatan',     'expense', 'heart-pulse'),
    (new.id, 'Pendidikan',    'expense', 'graduation-cap'),
    (new.id, 'Lainnya',       'expense', 'ellipsis'),
    (new.id, 'Gaji',          'income',  'briefcase'),
    (new.id, 'Bonus',         'income',  'gift'),
    (new.id, 'Investasi',     'income',  'trending-up'),
    (new.id, 'Pemasukan Lain','income',  'circle-plus');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Done. ✅
