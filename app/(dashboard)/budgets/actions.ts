"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

export type ActionResult = { error?: string; success?: boolean };

export type BudgetInput = {
  category_id: string;
  limit_amount: number;
};

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/budgets");
}

function validateLimit(limit: number): string | null {
  if (!limit || limit <= 0) return "Batas anggaran harus lebih dari 0.";
  return null;
}

export async function createBudget(input: BudgetInput): Promise<ActionResult> {
  if (!input.category_id) return { error: "Pilih kategori." };
  const err = validateLimit(input.limit_amount);
  if (err) return { error: err };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase.from("budgets").insert({
    user_id: user.id,
    category_id: input.category_id,
    limit_amount: Math.round(input.limit_amount),
  });

  if (error) {
    // Unique (user_id, category_id) violation.
    if (error.code === "23505")
      return { error: "Kategori ini sudah memiliki anggaran." };
    return { error: error.message };
  }
  revalidateAll();
  return { success: true };
}

export async function updateBudget(
  id: string,
  limit_amount: number,
): Promise<ActionResult> {
  const err = validateLimit(limit_amount);
  if (err) return { error: err };

  const supabase = createClient();
  const { error } = await supabase
    .from("budgets")
    .update({ limit_amount: Math.round(limit_amount) })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("budgets").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}
