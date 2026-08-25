"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import type { CategoryKind } from "@/types/database";

export type ActionResult = { error?: string; success?: boolean };

export type CategoryInput = {
  name: string;
  type: CategoryKind;
  icon_name: string;
};

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath("/budgets");
  revalidatePath("/transactions");
}

function validateCategory(input: CategoryInput): string | null {
  if (!input.name.trim()) return "Nama kategori tidak boleh kosong.";
  if (!input.type) return "Pilih tipe kategori.";
  return null;
}

export async function createCategory(input: CategoryInput): Promise<ActionResult> {
  const err = validateCategory(input);
  if (err) return { error: err };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    name: input.name.trim(),
    type: input.type,
    icon_name: input.icon_name || "ellipsis",
  });

  if (error) {
    return { error: error.message };
  }
  revalidateAll();
  return { success: true };
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<ActionResult> {
  const err = validateCategory(input);
  if (err) return { error: err };

  const supabase = createClient();
  const { error } = await supabase
    .from("categories")
    .update({
      name: input.name.trim(),
      type: input.type,
      icon_name: input.icon_name || "ellipsis",
    })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidateAll();
  return { success: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    // Check for foreign key violation (transactions or budgets attached)
    if (error.code === "23503") {
      return { error: "Kategori tidak bisa dihapus karena sedang digunakan dalam transaksi atau anggaran." };
    }
    return { error: error.message };
  }
  revalidateAll();
  return { success: true };
}
