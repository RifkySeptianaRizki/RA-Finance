-- ============================================================================
-- Custom monthly billing/payday cycle start day per user (1..31, default 1)
-- Safe and idempotent to run on top of 0004_profiles.sql
-- ============================================================================

alter table public.profiles
  add column if not exists cycle_start_day integer not null default 1;

alter table public.profiles
  drop constraint if exists profiles_cycle_start_day_check;

alter table public.profiles
  add constraint profiles_cycle_start_day_check
  check (cycle_start_day between 1 and 31);
