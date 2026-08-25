/**
 * Database type definitions for Supabase.
 *
 * These mirror the SQL schema in `supabase/migrations`. They give us fully
 * typed queries (`supabase.from("transactions").select()` is type-checked).
 *
 * If you change the schema, regenerate/update these types to match. You can
 * also auto-generate with:
 *   npx supabase gen types typescript --project-id <ref> > types/database.ts
 */

export type AccountType =
  | "cash"
  | "bank"
  | "ewallet"
  | "credit"
  | "savings"
  | "other";

export type TransactionType = "income" | "expense" | "transfer";
export type CategoryKind = "income" | "expense";

export interface Database {
  public: {
    Tables: {
      accounts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: AccountType;
          balance: number;
          account_number: string | null;
          icon_name: string | null;
          color: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          type?: AccountType;
          balance?: number;
          account_number?: string | null;
          icon_name?: string | null;
          color?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["accounts"]["Insert"]>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: CategoryKind;
          icon_name: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          type: CategoryKind;
          icon_name?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["categories"]["Insert"]>;
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          account_id: string;
          to_account_id: string | null;
          category_id: string | null;
          amount: number;
          type: TransactionType;
          date: string; // ISO date (YYYY-MM-DD)
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          account_id: string;
          to_account_id?: string | null;
          category_id?: string | null;
          amount: number;
          type: TransactionType;
          date: string;
          note?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["transactions"]["Insert"]>;
        Relationships: [];
      };
      budgets: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          limit_amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          category_id: string;
          limit_amount: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["budgets"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      account_type: AccountType;
      transaction_type: TransactionType;
      category_kind: CategoryKind;
    };
  };
}

// Convenience row aliases used throughout the app.
export type Account = Database["public"]["Tables"]["accounts"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type Budget = Database["public"]["Tables"]["budgets"]["Row"];

// A transaction joined with its category + account (used by the UI lists).
export type TransactionWithRelations = Transaction & {
  category: Pick<Category, "id" | "name" | "icon_name" | "type"> | null;
  account: Pick<Account, "id" | "name" | "icon_name" | "color"> | null;
  to_account: Pick<Account, "id" | "name"> | null;
};
