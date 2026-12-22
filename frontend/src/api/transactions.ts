import { apiRequest, apiRequestWithMeta } from "./client";
import { todayISO } from "@/lib/format";
import type {
  TransactionsMeta,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database";

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  date: string;
  note?: string | null;
}

export interface TransactionFilters {
  range?: "today" | "week" | "month" | "all";
  month?: number;
  year?: number;
  account_id?: string;
  category_id?: string;
  type?: TransactionType | "";
  q?: string;
  cursor?: string;
  limit?: number;
  offset?: number;
  page?: number;
}

export async function fetchTransactions(
  filters: TransactionFilters = {},
): Promise<{ items: TransactionWithRelations[]; meta?: TransactionsMeta }> {
  const params = new URLSearchParams();
  params.set("today", todayISO());
  if (filters.range) params.set("range", filters.range);
  if (filters.month) params.set("month", String(filters.month));
  if (filters.year) params.set("year", String(filters.year));
  if (filters.account_id) params.set("account_id", filters.account_id);
  if (filters.category_id) params.set("category_id", filters.category_id);
  if (filters.type) params.set("type", filters.type);
  if (filters.q) params.set("q", filters.q);
  if (filters.cursor) params.set("cursor", filters.cursor);
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined) params.set("offset", String(filters.offset));
  if (filters.page) params.set("page", String(filters.page));

  const qs = params.toString();
  const res = await apiRequestWithMeta<
    TransactionWithRelations[],
    TransactionsMeta
  >(`/transactions${qs ? `?${qs}` : ""}`);

  return { items: res.data, meta: res.meta };
}

export function createTransaction(
  input: TransactionInput,
): Promise<TransactionWithRelations> {
  const isTransfer = input.type === "transfer";
  return apiRequest<TransactionWithRelations>("/transactions", {
    method: "POST",
    body: JSON.stringify({
      type: input.type,
      amount: Math.round(input.amount),
      account_id: input.account_id,
      to_account_id: isTransfer ? (input.to_account_id ?? null) : null,
      category_id: isTransfer ? null : (input.category_id ?? null),
      date: input.date,
      note: input.note?.trim() || null,
    }),
  });
}

export function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<TransactionWithRelations> {
  const isTransfer = input.type === "transfer";
  return apiRequest<TransactionWithRelations>(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      type: input.type,
      amount: Math.round(input.amount),
      account_id: input.account_id,
      to_account_id: isTransfer ? (input.to_account_id ?? null) : null,
      category_id: isTransfer ? null : (input.category_id ?? null),
      date: input.date,
      note: input.note?.trim() || null,
    }),
  });
}

export function deleteTransaction(
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/transactions/${id}`, {
    method: "DELETE",
  });
}
