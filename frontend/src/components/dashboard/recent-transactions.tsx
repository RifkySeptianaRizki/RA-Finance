import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { TransactionWithRelations } from "@/types/database";
import { TransactionList } from "@/components/transactions/transaction-list";

export function RecentTransactions({
  transactions,
}: {
  transactions: TransactionWithRelations[];
}) {
  return (
    <section className="pb-4 sm:pb-0">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <h2 className="text-base font-bold tracking-tight">
          Transaksi terakhir
        </h2>
        <Link
          to="/transactions"
          className="flex shrink-0 items-center gap-0.5 text-xs sm:text-sm font-semibold text-primary transition-opacity hover:opacity-80"
        >
          Lihat semua
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <TransactionList
        transactions={transactions}
        emptyLabel="Belum ada transaksi. Tekan tombol + untuk mulai mencatat."
      />
    </section>
  );
}
