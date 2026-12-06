import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { TransactionForm } from "./transaction-form";
import type {
  Account,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database";

export function TransactionModal({
  open,
  onOpenChange,
  accounts,
  categories,
  transaction,
  duplicateFrom,
  defaultType = "expense",
  sessionKey = 0,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  categories: Category[];
  transaction?: TransactionWithRelations | null;
  duplicateFrom?: TransactionWithRelations | null;
  defaultType?: TransactionType;
  sessionKey?: number;
}) {
  const formKey = transaction
    ? `edit-${transaction.id}-${sessionKey}`
    : duplicateFrom
      ? `dup-${duplicateFrom.id}-${sessionKey}`
      : `new-${defaultType}-${sessionKey}`;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={
        transaction
          ? "Ubah transaksi"
          : duplicateFrom
            ? "Catat ulang transaksi"
            : "Tambah transaksi"
      }
      description={
        duplicateFrom
          ? "Buat transaksi baru dari catatan sebelumnya dengan tanggal hari ini."
          : "Catat pemasukan, pengeluaran, atau transfer antar dompet."
      }
    >
      <TransactionForm
        key={formKey}
        accounts={accounts}
        categories={categories}
        initial={transaction}
        duplicateFrom={duplicateFrom}
        defaultType={defaultType}
        onSuccess={() => onOpenChange(false)}
      />
    </ResponsiveModal>
  );
}
