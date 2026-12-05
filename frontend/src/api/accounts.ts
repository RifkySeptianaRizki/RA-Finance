import { apiRequest } from "./client";
import type { Account, AccountType } from "@/types/database";

export interface AccountInput {
  name: string;
  type: AccountType;
  account_number?: string | null;
  icon_name?: string | null;
  color?: string | null;
  balance?: number;
}

export function fetchAccounts(): Promise<Account[]> {
  return apiRequest<Account[]>("/accounts");
}

export function createAccount(input: AccountInput): Promise<Account> {
  return apiRequest<Account>("/accounts", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      balance:
        input.balance !== undefined ? Math.round(input.balance) : undefined,
    }),
  });
}

export function updateAccount(
  id: string,
  input: Omit<AccountInput, "balance">,
): Promise<Account> {
  return apiRequest<Account>(`/accounts/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteAccount(
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/accounts/${id}`, {
    method: "DELETE",
  });
}
