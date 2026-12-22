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
  duplicateFrom?: TransactionWithRelations | null;
};

type Ctx = { open: (args?: OpenArgs) => void };

const TransactionModalContext = React.createContext<Ctx | null>(null);

export function TransactionModalProvider({
  accounts,
  categories,
  isLoading = false,
  children,
}: {
  accounts: Account[];
  categories: Category[];
  isLoading?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<TransactionType>("expense");
  const [transaction, setTransaction] =
    React.useState<TransactionWithRelations | null>(null);
  const [duplicateFrom, setDuplicateFrom] =
    React.useState<TransactionWithRelations | null>(null);
  const [sessionKey, setSessionKey] = React.useState(0);

  const openModal = React.useCallback((args?: OpenArgs) => {
    const dup = args?.duplicateFrom ?? null;
    setType(dup?.type ?? args?.type ?? "expense");
    setTransaction(dup ? null : (args?.transaction ?? null));
    setDuplicateFrom(dup);
    setSessionKey((k) => k + 1);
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
        duplicateFrom={duplicateFrom}
        defaultType={type}
        isLoading={isLoading}
        sessionKey={sessionKey}
      />
    </TransactionModalContext.Provider>
  );
}

export function useTransactionModal() {
  const ctx = React.useContext(TransactionModalContext);
  if (!ctx) {
    throw new Error(
      "useTransactionModal must be used within a TransactionModalProvider",
    );
  }
  return ctx;
}
