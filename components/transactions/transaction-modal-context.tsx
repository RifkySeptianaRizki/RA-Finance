"use client";

import * as React from "react";
import type {
  Account,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database";
import { TransactionModal } from "./transaction-modal";

type OpenArgs = {
  type?: TransactionType;
  transaction?: TransactionWithRelations | null;
};

type Ctx = { open: (args?: OpenArgs) => void };

const TransactionModalContext = React.createContext<Ctx | null>(null);

/**
 * Provides a single, app-wide add/edit transaction modal. Any component under
 * the dashboard can call `useTransactionModal().open()` — e.g. the FAB, the
 * dashboard quick-actions, or a transaction row's edit button.
 */
export function TransactionModalProvider({
  accounts,
  categories,
  children,
}: {
  accounts: Account[];
  categories: Category[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<TransactionType>("expense");
  const [transaction, setTransaction] =
    React.useState<TransactionWithRelations | null>(null);

  const openModal = React.useCallback((args?: OpenArgs) => {
    setType(args?.type ?? "expense");
    setTransaction(args?.transaction ?? null);
    setOpen(true);
  }, []);

  const value = React.useMemo(() => ({ open: openModal }), [openModal]);

  return (
    <TransactionModalContext.Provider value={value}>
      {children}
      <TransactionModal
        open={open}
        onOpenChange={setOpen}
        accounts={accounts}
        categories={categories}
        transaction={transaction}
        defaultType={type}
      />
    </TransactionModalContext.Provider>
  );
}

export function useTransactionModal() {
  const ctx = React.useContext(TransactionModalContext);
  if (!ctx)
    throw new Error(
      "useTransactionModal must be used within a TransactionModalProvider",
    );
  return ctx;
}
