"use client";

import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { TransactionForm } from "./transaction-form";
import type {
  Account,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database";

/**
 * Add/Edit transaction in a bottom sheet (mobile) or centered dialog (desktop).
 * Radix unmounts the content on close, so the form resets between openings.
 */
export function TransactionModal({
  open,
  onOpenChange,
  accounts,
  categories,
  transaction,
  defaultType = "expense",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  categories: Category[];
  transaction?: TransactionWithRelations | null;
  defaultType?: TransactionType;
}) {
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={transaction ? "Ubah transaksi" : "Tambah transaksi"}
      description="Catat pemasukan, pengeluaran, atau transfer antar dompet."
    >
      <TransactionForm
        accounts={accounts}
        categories={categories}
        initial={transaction}
        defaultType={defaultType}
        onSuccess={() => onOpenChange(false)}
      />
    </ResponsiveModal>
  );
}
