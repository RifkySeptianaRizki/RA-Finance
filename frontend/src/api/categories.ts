import { apiRequest } from "./client";
import type { Category, CategoryKind, ExpenseNature } from "@/types/database";

export interface CategoryInput {
  name: string;
  type: CategoryKind;
  expense_nature?: ExpenseNature;
  icon_name: string;
}

export function fetchCategories(): Promise<Category[]> {
  return apiRequest<Category[]>("/categories");
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return apiRequest<Category>("/categories", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      type: input.type,
      expense_nature:
        input.type === "income"
          ? "spending_limit"
          : (input.expense_nature ?? "spending_limit"),
      icon_name: input.icon_name || "ellipsis",
    }),
  });
}

export function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<Category> {
  return apiRequest<Category>(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      name: input.name.trim(),
      type: input.type,
      expense_nature:
        input.type === "income"
          ? "spending_limit"
          : (input.expense_nature ?? "spending_limit"),
      icon_name: input.icon_name || "ellipsis",
    }),
  });
}

export function deleteCategory(
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/categories/${id}`, {
    method: "DELETE",
  });
}
