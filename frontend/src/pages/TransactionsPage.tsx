import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Search, X } from "lucide-react";
import type { TransactionType, TransactionWithRelations } from "@/types/database";
import {
  useAccounts,
  useCategories,
  useTransactions,
} from "@/hooks/useFinanceQueries";
import { formatIDR, formatPeriodRange } from "@/lib/format";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Icon } from "@/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Range = "month" | "all";

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const range: Range = searchParams.get("range") === "all" ? "all" : "month";
  const paramAccount = searchParams.get("account") ?? "";
  const paramCategory = searchParams.get("category") ?? "";

  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<TransactionType | "">("");
  const [accountFilter, setAccountFilter] = React.useState(paramAccount);
  const [categoryFilter, setCategoryFilter] = React.useState(paramCategory);

  React.useEffect(() => {
    setAccountFilter(paramAccount);
  }, [paramAccount]);

  React.useEffect(() => {
    setCategoryFilter(paramCategory);
  }, [paramCategory]);

  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();

  const { data, isLoading, isError, error, refetch } = useTransactions({
    range,
    q: debouncedSearch || undefined,
    type: typeFilter || undefined,
    account_id: accountFilter || undefined,
    category_id: categoryFilter || undefined,
  });

  const transactions = data?.items ?? [];
  const meta = data?.meta;
  const cycleStartDay = meta?.cycle_start_day ?? 1;
  const income = React.useMemo(
    () => sumByType(transactions, "income"),
    [transactions],
  );
  const expense = React.useMemo(
    () => sumByType(transactions, "expense"),
    [transactions],
  );

  const hasExtraFilter = Boolean(
    debouncedSearch || typeFilter || accountFilter || categoryFilter,
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
          {range === "month"
            ? formatPeriodRange(meta?.period_start, meta?.period_end, cycleStartDay)
            : "Semua transaksi"}
        </p>
      </div>

      {/* Liquid Glass 3D Range filter + Search */}
      <div className="flex flex-nowrap items-center justify-between gap-2 sm:gap-3">
        <div className="inline-flex shrink-0 rounded-full border border-white/20 bg-white/10 p-1 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]">
          <FilterPill
            to="/transactions"
            label={cycleStartDay > 1 ? "Periode ini" : "Bulan ini"}
            active={range === "month"}
          />
          <FilterPill
            to="/transactions?range=all"
            label="Semua"
            active={range === "all"}
          />
        </div>

        {/* Search input */}
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 sm:left-3.5 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari catatan, kategori, dompet..."
            className="h-10 md:h-9 w-full min-w-0 overflow-hidden text-ellipsis whitespace-nowrap rounded-full border border-white/15 bg-white/5 pl-8 sm:pl-9 pr-7 sm:pr-8 text-base md:text-sm text-foreground placeholder:text-xs md:placeholder:text-xs placeholder:text-muted-foreground placeholder:text-ellipsis focus:border-primary/60 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Liquid Glass filter dropdowns — always single-row on mobile & desktop */}
      <div className="flex w-full min-w-0 flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
        <Select
          value={typeFilter || "all"}
          onValueChange={(v) =>
            setTypeFilter(v === "all" ? "" : (v as TransactionType))
          }
        >
          <SelectTrigger
            aria-label="Filter tipe"
            className="h-8 sm:h-9 w-auto shrink-0 gap-1.5 sm:gap-2.5 rounded-full border-white/15 bg-white/[0.06] pl-3 pr-2.5 sm:pl-4 sm:pr-3.5 py-1 text-[11px] sm:text-xs font-medium text-foreground backdrop-blur-md transition-colors hover:bg-white/[0.1] focus:ring-1 focus:ring-primary/60 focus:ring-offset-0"
          >
            <SelectValue placeholder="Semua tipe" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Semua tipe
            </SelectItem>
            <SelectItem value="expense" className="text-xs">
              Pengeluaran
            </SelectItem>
            <SelectItem value="income" className="text-xs">
              Pemasukan
            </SelectItem>
            <SelectItem value="transfer" className="text-xs">
              Transfer
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={accountFilter || "all"}
          onValueChange={(v) => setAccountFilter(v === "all" ? "" : v)}
        >
          <SelectTrigger
            aria-label="Filter dompet"
            className="h-8 sm:h-9 w-auto shrink-0 max-w-[140px] sm:max-w-[200px] gap-1.5 sm:gap-2.5 rounded-full border-white/15 bg-white/[0.06] pl-3 pr-2.5 sm:pl-4 sm:pr-3.5 py-1 text-[11px] sm:text-xs font-medium text-foreground backdrop-blur-md transition-colors hover:bg-white/[0.1] focus:ring-1 focus:ring-primary/60 focus:ring-offset-0"
          >
            <SelectValue placeholder="Semua dompet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Semua dompet
            </SelectItem>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id} className="text-xs">
                <span className="flex items-center gap-2">
                  <Icon
                    name={a.icon_name}
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: a.color ?? undefined }}
                  />
                  <span className="truncate">{a.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={categoryFilter || "all"}
          onValueChange={(v) => setCategoryFilter(v === "all" ? "" : v)}
        >
          <SelectTrigger
            aria-label="Filter kategori"
            className="h-8 sm:h-9 w-auto shrink-0 max-w-[145px] sm:max-w-[210px] gap-1.5 sm:gap-2.5 rounded-full border-white/15 bg-white/[0.06] pl-3 pr-2.5 sm:pl-4 sm:pr-3.5 py-1 text-[11px] sm:text-xs font-medium text-foreground backdrop-blur-md transition-colors hover:bg-white/[0.1] focus:ring-1 focus:ring-primary/60 focus:ring-offset-0"
          >
            <SelectValue placeholder="Semua kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Semua kategori
            </SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id} className="text-xs">
                <span className="flex items-center gap-2">
                  <Icon name={c.icon_name} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{c.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasExtraFilter && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTypeFilter("");
              setAccountFilter("");
              setCategoryFilter("");
              if (paramAccount || paramCategory) {
                const next = new URLSearchParams(searchParams);
                next.delete("account");
                next.delete("category");
                setSearchParams(next, { replace: true });
              }
            }}
            className="h-8 sm:h-9 shrink-0 rounded-full border border-white/15 bg-white/5 px-3 sm:px-3.5 text-[11px] sm:text-xs font-medium text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>

      {/* Summary of the visible set in 3D Liquid Glass Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <SummaryStat label="Pemasukan" value={income} tone="income" />
        <SummaryStat label="Pengeluaran" value={expense} tone="expense" />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : isError ? (
        <Card className="p-6 text-center space-y-3">
          <p className="font-semibold text-destructive">
            Gagal memuat transaksi
          </p>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Terjadi kesalahan."}
          </p>
          <Button onClick={() => void refetch()} size="sm">
            Coba lagi
          </Button>
        </Card>
      ) : (
        <TransactionList
          transactions={transactions}
          grouped
          emptyLabel={
            hasExtraFilter
              ? "Tidak ada transaksi yang sesuai filter."
              : range === "month"
                ? cycleStartDay > 1
                  ? "Belum ada transaksi pada periode ini."
                  : "Belum ada transaksi bulan ini."
                : "Belum ada transaksi. Tekan tombol + untuk mulai mencatat."
          }
        />
      )}
    </div>
  );
}

function FilterPill({
  to,
  label,
  active,
}: {
  to: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "whitespace-nowrap rounded-full px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-200",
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
          : "border border-rose-500/25 bg-gradient-to-br from-rose-950/40 via-rose-950/30 to-[#140c0d]",
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-md shadow-sm",
          isIncome
            ? "border-primary/30 bg-primary/20 text-primary"
            : "border-rose-500/30 bg-rose-500/20 text-rose-400",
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
            isIncome ? "text-primary/90" : "text-rose-400/80",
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
