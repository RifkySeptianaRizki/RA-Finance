"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import type { TransactionType } from "@/types/database";

export type ActionResult = { error?: string; success?: boolean };

export type TransactionInput = {
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  date: string;
  note?: string | null;
};

// Revalidate every screen whose data depends on transactions/balances.
function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/accounts");
  revalidatePath("/budgets");
}

function validate(input: TransactionInput): string | null {
  if (!input.account_id) return "Pilih sumber dana.";
  if (!input.amount || input.amount <= 0) return "Nominal harus lebih dari 0.";
  if (!input.date) return "Tanggal wajib diisi.";
  if (input.type === "transfer") {
    if (!input.to_account_id) return "Pilih dompet tujuan.";
    if (input.to_account_id === input.account_id)
      return "Dompet tujuan harus berbeda.";
  }
  return null;
}

/** Normalize the payload so it satisfies the DB shape constraint. */
function normalize(input: TransactionInput) {
  const isTransfer = input.type === "transfer";
  return {
    type: input.type,
    amount: Math.round(input.amount),
    account_id: input.account_id,
    to_account_id: isTransfer ? input.to_account_id! : null,
    category_id: isTransfer ? null : (input.category_id ?? null),
    date: input.date,
    note: input.note?.trim() || null,
  };
}

export async function createTransaction(
  input: TransactionInput,
): Promise<ActionResult> {
  const err = validate(input);
  if (err) return { error: err };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase
    .from("transactions")
    .insert({ ...normalize(input), user_id: user.id });

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<ActionResult> {
  const err = validate(input);
  if (err) return { error: err };

  const supabase = createClient();
  const { error } = await supabase
    .from("transactions")
    .update(normalize(input))
    .eq("id", id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}
