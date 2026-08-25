"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import type { AccountType } from "@/types/database";

export type ActionResult = { error?: string; success?: boolean };

export type AccountInput = {
  name: string;
  type: AccountType;
  account_number?: string | null;
  icon_name?: string | null;
  color?: string | null;
  /** Opening balance — only honored on create. */
  balance?: number;
};

const TYPES: AccountType[] = [
  "cash",
  "bank",
  "ewallet",
  "credit",
  "savings",
  "other",
];

// Anything that shows a balance depends on the account list.
function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
}

function validate(input: AccountInput): string | null {
  const name = input.name?.trim();
  if (!name) return "Nama dompet wajib diisi.";
  if (name.length > 60) return "Nama dompet terlalu panjang.";
  if (!TYPES.includes(input.type)) return "Jenis dompet tidak valid.";
  return null;
}

export async function createAccount(input: AccountInput): Promise<ActionResult> {
  const err = validate(input);
  if (err) return { error: err };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase.from("accounts").insert({
    user_id: user.id,
    name: input.name.trim(),
    type: input.type,
    account_number: input.account_number ?? null,
    icon_name: input.icon_name ?? null,
    color: input.color ?? null,
    balance: Math.round(input.balance ?? 0),
  });

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

/**
 * Update account metadata only. Balance is intentionally NOT editable here —
 * it is derived from transactions (opening balance + income/expense/transfers)
 * and kept correct by DB triggers. To change a balance, record a transaction.
 */
export async function updateAccount(
  id: string,
  input: AccountInput,
): Promise<ActionResult> {
  const err = validate(input);
  if (err) return { error: err };

  const supabase = createClient();
  const { error } = await supabase
    .from("accounts")
    .update({
      name: input.name.trim(),
      type: input.type,
      account_number: input.account_number ?? null,
      icon_name: input.icon_name ?? null,
      color: input.color ?? null,
    })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

/**
 * Delete an account. Related transactions cascade-delete at the DB level, and
 * the balance trigger unwinds any transfer effects on counterpart accounts.
 * The UI confirms first and shows how many transactions will be removed.
 */
export async function deleteAccount(id: string): Promise<ActionResult> {
  const supabase = createClient();

  // Guard: keep at least one wallet so the app remains usable.
  const { count } = await supabase
    .from("accounts")
    .select("id", { count: "exact", head: true });
  if ((count ?? 0) <= 1) {
    return { error: "Minimal harus ada satu dompet." };
  }

  const { error } = await supabase.from("accounts").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}
