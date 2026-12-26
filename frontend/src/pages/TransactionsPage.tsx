import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Loader2,
  Search,
  X,
} from "lucide-react";
import type { TransactionType, TransactionWithRelations } from "@/types/database";
import {
  useAccounts,
  useCategories,
  useDashboard,
  useInfiniteTransactions,
} from "@/hooks/useFinanceQueries";
import {
  computeWeekWindow,
  formatDate,
  formatPeriodRange,
  formatWeekRange,
  todayISO,
} from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { LiquidGlassSurface } from "@/components/ui/liquid-glass-surface";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Icon } from "@/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TransactionGroupListSkeleton,
  TransactionRowSkeleton,
  TransactionsSummarySkeleton,
} from "@/components/ui/page-skeletons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Range = "today" | "week" | "month" | "all";
const PAGE_SIZE = 30;

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawRange = searchParams.get("range");
  const range: Range =
    rawRange === "today" || rawRange === "week" || rawRange === "all"
      ? rawRange
      : "month";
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

  const { data: dashboardData } = useDashboard();
  const { data: fetchedAccounts } = useAccounts({
    enabled: !dashboardData?.accounts,
  });
  const accounts = fetchedAccounts ?? dashboardData?.accounts ?? [];
  const { data: categories = [] } = useCategories();

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    error,
    refetch,
  } = useInfiniteTransactions(
    {
      range,
      q: debouncedSearch || undefined,
      type: typeFilter || undefined,
      account_id: accountFilter || undefined,
      category_id: categoryFilter || undefined,
    },
    PAGE_SIZE,
  );

  // Automatic infinite scroll via IntersectionObserver sentinel
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "260px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const todayDate = React.useMemo(() => {
    void range;
    return todayISO();
  }, [range]);
  const weekWindow = React.useMemo(() => {
    void range;
    return computeWeekWindow();
  }, [range]);

  const rawTransactions = React.useMemo(() => {
    const pages = data?.pages ?? [];
    if (pages.length === 0) return [];
    const seen = new Set<string>();
    const merged: TransactionWithRelations[] = [];
    for (const page of pages) {
      for (const tx of page.items) {
        if (!seen.has(tx.id)) {
          seen.add(tx.id);
          merged.push(tx);
        }
      }
    }
    return merged;
  }, [data?.pages]);

  const transactions = React.useMemo(() => {
    if (range === "today") {
      return rawTransactions.filter((t) => t.date === todayDate);
    }
    if (range === "week") {
      return rawTransactions.filter(
        (t) => t.date >= weekWindow.start && t.date <= weekWindow.end,
      );
    }
    return rawTransactions;
  }, [rawTransactions, range, todayDate, weekWindow]);

  const meta = data?.pages[0]?.meta;
  const cycleStartDay = meta?.cycle_start_day ?? 1;
  const income = React.useMemo(
    () => meta?.total_income ?? sumByType(transactions, "income"),
    [meta?.total_income, transactions],
  );
  const expense = React.useMemo(
    () => meta?.total_expense ?? sumByType(transactions, "expense"),
    [meta?.total_expense, transactions],
  );

  const totalCount = meta?.total ?? transactions.length;
  const isFilterRefetching = isFetching && !isLoading && !isFetchingNextPage;

  const hasExtraFilter = Boolean(
    debouncedSearch || typeFilter || accountFilter || categoryFilter,
  );

  const syncQueryParam = React.useCallback(
    (key: "account" | "category", value: string) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const buildRangeUrl = React.useCallback(
    (target: Range) => {
      const next = new URLSearchParams(searchParams);
      if (target === "month") next.delete("range");
      else next.set("range", target);
      const qs = next.toString();
      return qs ? `/transactions?${qs}` : "/transactions";
    },
    [searchParams],
  );

  const subtitleLabel =
    range === "today"
      ? `Hari ini · ${formatDate(todayDate)}`
      : range === "week"
        ? formatWeekRange(weekWindow.start, weekWindow.end)
        : range === "month"
          ? formatPeriodRange(
              meta?.period_start,
              meta?.period_end,
              cycleStartDay,
            )
          : "Semua transaksi";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
          {subtitleLabel}
        </p>
      </div>

      {/* Search + Liquid Glass 3D Range filter + Dropdown filters */}
      <div className="space-y-2.5 sm:space-y-3">
        <div className="flex h-10 w-full min-w-0 items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 backdrop-blur-md transition-colors focus-within:border-primary/60">
          <Search className="h-4 w-4 shrink-0 text-white/45" />
          <div className="relative flex h-full min-w-0 flex-1 items-center">
            {!search && (
              <span className="pointer-events-none truncate text-xs font-normal text-white/40">
                Cari catatan, kategori, dompet...
              </span>
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari transaksi"
              className="absolute inset-0 h-full w-full min-w-0 bg-transparent text-base md:text-sm text-foreground outline-none"
            />
          </div>
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="shrink-0 text-white/50 transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Liquid Glass 3D Range filter */}
        <div className="grid grid-cols-4 sm:inline-flex w-full sm:w-auto rounded-full border border-white/20 bg-white/10 p-1 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]">
          <FilterPill
            to={buildRangeUrl("today")}
            label="Hari ini"
            active={range === "today"}
          />
          <FilterPill
            to={buildRangeUrl("week")}
            label="Minggu ini"
            active={range === "week"}
          />
          <FilterPill
            to={buildRangeUrl("month")}
            label={cycleStartDay > 1 ? "Periode ini" : "Bulan ini"}
            active={range === "month"}
          />
          <FilterPill
            to={buildRangeUrl("all")}
            label="Semua"
            active={range === "all"}
          />
        </div>

        {/* Compact Liquid Glass filter dropdowns */}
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
            onValueChange={(v) => {
              const nextVal = v === "all" ? "" : v;
              setAccountFilter(nextVal);
              syncQueryParam("account", nextVal);
            }}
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
            onValueChange={(v) => {
              const nextVal = v === "all" ? "" : v;
              setCategoryFilter(nextVal);
              syncQueryParam("category", nextVal);
            }}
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
      </div>

      {/* Summary of the full filtered set in 3D Liquid Glass Cards */}
      {isLoading ? (
        <TransactionsSummarySkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <SummaryStat label="Pemasukan" value={income} tone="income" />
          <SummaryStat label="Pengeluaran" value={expense} tone="expense" />
        </div>
      )}

      {/* Subtle top loading bar during filter/search transitions */}
      {isFilterRefetching && (
        <div
          aria-hidden="true"
          className="relative h-0.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
        >
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent animate-loading-sweep" />
        </div>
      )}

      {isLoading ? (
        <TransactionGroupListSkeleton groups={2} rowsPerGroup={3} />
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
        <div
          className={cn(
            "space-y-4 transition-opacity duration-200",
            isFilterRefetching && "opacity-75",
          )}
        >
          <TransactionList
            transactions={transactions}
            grouped
            emptyLabel={
              hasExtraFilter
                ? "Tidak ada transaksi yang sesuai filter."
                : range === "today"
                  ? "Belum ada transaksi hari ini."
                  : range === "week"
                    ? "Belum ada transaksi minggu ini."
                    : range === "month"
                      ? cycleStartDay > 1
                        ? "Belum ada transaksi pada periode ini."
                        : "Belum ada transaksi bulan ini."
                      : "Belum ada transaksi. Tekan tombol + untuk mulai mencatat."
            }
          />

          {/* Infinite Scroll Skeleton Rows */}
          {isFetchingNextPage && (
            <div className="space-y-0.5 pt-1">
              <TransactionRowSkeleton />
              <TransactionRowSkeleton />
              <TransactionRowSkeleton />
            </div>
          )}

          {/* Auto-scroll sentinel + manual "Muat lebih banyak" fallback button */}
          {hasNextPage && (
            <div
              ref={sentinelRef}
              className="flex flex-col items-center gap-2 pt-2 pb-4"
            >
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white/85 backdrop-blur-md transition-all hover:border-primary/45 hover:bg-primary/15 hover:text-primary active:scale-95 disabled:opacity-60"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    Memuat transaksi...
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5 text-primary" />
                    Muat lebih banyak
                  </>
                )}
              </button>
              {totalCount > transactions.length && (
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  Menampilkan {transactions.length} dari {totalCount} transaksi
                </p>
              )}
            </div>
          )}
        </div>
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
        "flex items-center justify-center text-center whitespace-nowrap rounded-full px-1.5 sm:px-3.5 py-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-normal sm:tracking-wider transition-all duration-200",
        active
          ? "bg-primary text-slate-950 font-bold shadow-[0_4px_12px_rgba(209,254,23,0.35)]"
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
    <LiquidGlassSurface
      radius={24}
      glassColor={
        isIncome ? "rgba(209, 254, 23, 0.10)" : "rgba(244, 63, 94, 0.11)"
      }
      borderColor={
        isIncome ? "rgba(209, 254, 23, 0.38)" : "rgba(251, 113, 133, 0.38)"
      }
    >
      <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4">
        <span
          aria-hidden="true"
          className={cn(
            "flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl border shadow-sm",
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
            <AnimatedCurrency value={value} />
          </p>
        </div>
      </div>
    </LiquidGlassSurface>
  );
}

function sumByType(
  txs: TransactionWithRelations[],
  type: "income" | "expense",
): number {
  return txs.reduce((s, t) => (t.type === type ? s + t.amount : s), 0);
}
