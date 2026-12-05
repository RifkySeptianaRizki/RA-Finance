-- ============================================================================
-- M-Finance — Prevent negative wallet balance on net balance reductions
-- Safe & idempotent on top of 0001_init.sql.
-- Only blocks operations whose NET balance effect on an account is negative
-- (e.g. expense/transfer on an empty or insufficient wallet, income deletion
-- whose funds were spent, or editing an amount so a wallet drops < 0).
-- ============================================================================

create or replace function public.assert_non_negative_if_reduced(
  p_account_id uuid,
  p_net_delta numeric
) returns void
language plpgsql
as $$
declare
  v_bal numeric;
begin
  if p_account_id is null or p_net_delta >= 0 then
    return;
  end if;
  select balance into v_bal from public.accounts where id = p_account_id;
  if coalesce(v_bal, 0) < 0 then
    raise exception 'Saldo dompet tidak mencukupi (tidak boleh minus).' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.handle_transaction_balance()
returns trigger
language plpgsql
as $$
declare
  v_delta_old_acc numeric := 0;
  v_delta_old_to  numeric := 0;
  v_delta_new_acc numeric := 0;
  v_delta_new_to  numeric := 0;
begin
  if (tg_op = 'INSERT') then
    perform public.apply_balance(new.type, new.account_id, new.to_account_id, new.amount, 1);
    if new.type in ('expense', 'transfer') then
      perform public.assert_non_negative_if_reduced(new.account_id, -new.amount);
    end if;
    return new;
  elsif (tg_op = 'DELETE') then
    perform public.apply_balance(old.type, old.account_id, old.to_account_id, old.amount, -1);
    if old.type = 'income' then
      perform public.assert_non_negative_if_reduced(old.account_id, -old.amount);
    elsif old.type = 'transfer' then
      perform public.assert_non_negative_if_reduced(old.to_account_id, -old.amount);
    end if;
    return old;
  elsif (tg_op = 'UPDATE') then
    perform public.apply_balance(old.type, old.account_id, old.to_account_id, old.amount, -1);
    perform public.apply_balance(new.type, new.account_id, new.to_account_id, new.amount, 1);

    -- Compute net delta per distinct account involved
    if old.type = 'income' then
      v_delta_old_acc := v_delta_old_acc - old.amount;
    elsif old.type = 'expense' then
      v_delta_old_acc := v_delta_old_acc + old.amount;
    elsif old.type = 'transfer' then
      v_delta_old_acc := v_delta_old_acc + old.amount;
      v_delta_old_to := v_delta_old_to - old.amount;
    end if;

    -- Fold new effect onto matching buckets or separate new buckets
    if new.account_id = old.account_id then
      if new.type = 'income' then
        v_delta_old_acc := v_delta_old_acc + new.amount;
      else
        v_delta_old_acc := v_delta_old_acc - new.amount;
      end if;
    elsif new.account_id = old.to_account_id then
      if new.type = 'income' then
        v_delta_old_to := v_delta_old_to + new.amount;
      else
        v_delta_old_to := v_delta_old_to - new.amount;
      end if;
    else
      if new.type = 'income' then
        v_delta_new_acc := new.amount;
      else
        v_delta_new_acc := -new.amount;
      end if;
    end if;

    if new.type = 'transfer' and new.to_account_id is not null then
      if new.to_account_id = old.account_id then
        v_delta_old_acc := v_delta_old_acc + new.amount;
      elsif new.to_account_id = old.to_account_id then
        v_delta_old_to := v_delta_old_to + new.amount;
      else
        v_delta_new_to := new.amount;
      end if;
    end if;

    perform public.assert_non_negative_if_reduced(old.account_id, v_delta_old_acc);
    perform public.assert_non_negative_if_reduced(old.to_account_id, v_delta_old_to);
    if new.account_id <> old.account_id and new.account_id <> coalesce(old.to_account_id, new.account_id) then
      perform public.assert_non_negative_if_reduced(new.account_id, v_delta_new_acc);
    end if;
    if new.to_account_id is not null and new.to_account_id <> old.account_id and new.to_account_id <> coalesce(old.to_account_id, new.to_account_id) then
      perform public.assert_non_negative_if_reduced(new.to_account_id, v_delta_new_to);
    end if;

    return new;
  end if;
  return null;
end;
$$;
