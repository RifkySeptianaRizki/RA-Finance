import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { TransactionWithRelations } from "@/types/database";
import { TransactionList } from "@/components/transactions/transaction-list";

/**
 * "Recent transactions" block for the dashboard: a titled section with a link
 * to the full transactions page and the five most recent rows.
 */
export function RecentTransactions({
  transactions,
}: {
  transactions: TransactionWithRelations[];
}) {
  return (
    <section className="pb-4 sm:pb-0">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-base font-bold">Transaksi terakhir</h2>
        <Link
          href="/transactions"
          className="flex items-center gap-0.5 text-sm font-medium text-primary transition-opacity hover:opacity-80"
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
