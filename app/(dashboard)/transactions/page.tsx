import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { TransactionWithRelations } from "@/types/database";
import { getTransactions } from "@/lib/data";
import { formatIDR, formatMonthLabel } from "@/lib/format";
import { TransactionList } from "@/components/transactions/transaction-list";
import { cn } from "@/lib/utils";

// Reflects fresh balances/rows after every mutation.
export const dynamic = "force-dynamic";

type Range = "month" | "all";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const range: Range = searchParams.range === "all" ? "all" : "month";
  const transactions = await getTransactions({
    currentMonthOnly: range === "month",
  });

  const income = sumByType(transactions, "income");
  const expense = sumByType(transactions, "expense");

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
        <p className="text-sm text-muted-foreground">
          {range === "month" ? formatMonthLabel() : "Semua transaksi"}
        </p>
      </div>

      {/* Liquid Glass 3D Range filter */}
      <div className="inline-flex rounded-full border border-white/20 bg-white/10 p-1 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]">
        <FilterPill href="/transactions" label="Bulan ini" active={range === "month"} />
        <FilterPill href="/transactions?range=all" label="Semua" active={range === "all"} />
      </div>

      {/* Summary of the visible set in 3D Liquid Glass Cards */}
      <div className="grid grid-cols-2 gap-3">
        <SummaryStat label="Pemasukan" value={income} tone="income" />
        <SummaryStat label="Pengeluaran" value={expense} tone="expense" />
      </div>

      <TransactionList
        transactions={transactions}
        grouped
        emptyLabel={
          range === "month"
            ? "Belum ada transaksi bulan ini."
            : "Belum ada transaksi. Tekan tombol + untuk mulai mencatat."
        }
      />
    </div>
  );
}

function FilterPill({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      className={cn(
        "rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all duration-200",
        active
          ? "bg-primary text-slate-950 font-bold shadow-[0_4px_12px_rgba(194,241,60,0.35)]"
          : "text-white/70 hover:text-white hover:bg-white/10",
      )}
    >
      {label}
    </Link>
  );
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "income" | "expense";
}) {
  const isIncome = tone === "income";
  return (
    <div
      className={cn(
        "relative overflow-hidden flex items-center gap-2 sm:gap-3 rounded-3xl p-3 sm:p-4 backdrop-blur-xl transition-all shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5)]",
        isIncome
          ? "border border-primary/30 bg-gradient-to-br from-primary/20 via-emerald-950/40 to-[#0c140d]"
          : "border border-rose-500/25 bg-gradient-to-br from-rose-950/40 via-rose-950/30 to-[#140c0d]"
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-md shadow-sm",
          isIncome
            ? "border-primary/30 bg-primary/20 text-primary"
            : "border-rose-500/30 bg-rose-500/20 text-rose-400"
        )}
      >
        {isIncome ? (
          <ArrowDownLeft className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.4} />
        ) : (
          <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.4} />
        )}
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <p
          className={cn(
            "text-[10px] sm:text-[11px] font-medium leading-none mb-1",
            isIncome ? "text-primary/90" : "text-rose-400/80"
          )}
        >
          {label}
        </p>
        <p className="text-[13px] sm:text-base font-bold text-white tabular-nums tracking-tight whitespace-nowrap overflow-x-auto scrollbar-none">
          {formatIDR(value)}
        </p>
      </div>
    </div>
  );
}

function sumByType(
  txs: TransactionWithRelations[],
  type: "income" | "expense",
): number {
  return txs.reduce((s, t) => (t.type === type ? s + t.amount : s), 0);
}
