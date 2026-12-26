import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ============================================================================
// 1. SHARED ROW & WIDGET SKELETONS
// ============================================================================

export function TransactionRowSkeleton({
  showActionPill = true,
}: {
  showActionPill?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="flex w-full items-center gap-1.5 sm:gap-2 rounded-2xl px-2 py-2"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 py-0.5">
        <Skeleton className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32 sm:w-44 rounded-lg" />
          <Skeleton className="h-3 w-24 sm:w-32 rounded-md bg-white/[0.04]" />
        </div>
        <div className="shrink-0 text-right">
          <Skeleton className="h-4 w-20 sm:w-24 rounded-lg" />
        </div>
      </div>
      {showActionPill && (
        <Skeleton className="h-8 w-8 sm:w-24 shrink-0 rounded-full bg-white/[0.04]" />
      )}
    </div>
  );
}

export function TransactionGroupListSkeleton({
  groups = 2,
  rowsPerGroup = 3,
}: {
  groups?: number;
  rowsPerGroup?: number;
}) {
  return (
    <div aria-hidden="true" className="space-y-5">
      {Array.from({ length: groups }).map((_, gIdx) => (
        <div key={gIdx}>
          <div className="mb-1.5 flex items-center justify-between px-2">
            <Skeleton className="h-3.5 w-24 rounded-md" />
            <Skeleton className="h-3.5 w-20 rounded-md" />
          </div>
          <div className="space-y-0.5">
            {Array.from({ length: rowsPerGroup }).map((__, rIdx) => (
              <TransactionRowSkeleton key={rIdx} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// 2. DASHBOARD PAGE & SECTION SKELETONS (Zero-CLS Mobile & Desktop)
// ============================================================================

export function BalanceCardSkeleton() {
  return (
    <div aria-hidden="true" className="relative w-full min-w-0">
      {/* Peeking lime-tinted top card */}
      <div className="relative z-0 mx-3.5 sm:mx-4 overflow-hidden rounded-t-[22px] border border-primary/30 bg-gradient-to-br from-primary/25 via-primary/15 to-emerald-950/50 px-4 pt-3.5 pb-16 sm:px-5 sm:pt-4 sm:pb-[72px]">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24 rounded-md bg-white/[0.14]" />
            <Skeleton className="h-5 w-32 sm:w-40 rounded-lg bg-white/[0.18]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="space-y-1.5 text-right">
              <Skeleton className="ml-auto h-3 w-16 rounded-md bg-white/[0.14]" />
              <Skeleton className="h-2.5 w-24 rounded-md bg-white/[0.12]" />
            </div>
            <Skeleton className="h-7 w-7 rounded-full bg-white/[0.14]" />
          </div>
        </div>
      </div>

      {/* Main curved dark liquid-glass pocket */}
      <div className="relative z-10 -mt-10 sm:-mt-11 rounded-3xl border border-white/[0.14] bg-[#10150e]/95 px-4 pt-6 pb-5 sm:px-5 sm:pt-7 sm:pb-6 backdrop-blur-xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.65)]">
        <Skeleton className="h-3 w-20 rounded-md" />
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <Skeleton className="h-8 sm:h-10 w-44 sm:w-56 rounded-xl" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
      </div>

      {/* Masuk & Keluar 2-col pills */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <div className="flex items-center gap-2 rounded-3xl border border-primary/20 bg-primary/[0.05] p-2.5 sm:p-3 backdrop-blur-md">
          <Skeleton className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-2xl bg-primary/15" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-12 rounded-md" />
            <Skeleton className="h-4 w-24 sm:w-28 rounded-lg" />
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-3xl border border-rose-400/20 bg-rose-500/[0.05] p-2.5 sm:p-3 backdrop-blur-md">
          <Skeleton className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-2xl bg-rose-500/15" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-12 rounded-md" />
            <Skeleton className="h-4 w-24 sm:w-28 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function QuickActionsSkeleton() {
  return (
    <SkeletonCard className="rounded-[42px] px-5 py-3.5 sm:px-7 sm:py-4">
      <div
        aria-hidden="true"
        className="mx-auto grid w-full max-w-[380px] sm:max-w-[440px] grid-cols-3 gap-4"
      >
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center justify-center gap-2 py-1"
          >
            <Skeleton className="h-14 w-14 sm:h-[60px] sm:w-[60px] rounded-full" />
            <Skeleton className="h-3 w-12 rounded-md bg-white/[0.06]" />
          </div>
        ))}
      </div>
    </SkeletonCard>
  );
}

export function CycleOverviewSkeleton() {
  return (
    <SkeletonCard className="p-4 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-28 rounded-lg" />
          <Skeleton className="h-3 w-36 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-4 w-12 rounded-md" />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3 w-28 rounded-md" />
          <Skeleton className="h-3 w-20 rounded-md" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 space-y-1.5">
          <Skeleton className="h-2.5 w-16 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-4 w-24 rounded-lg" />
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 space-y-1.5">
          <Skeleton className="h-2.5 w-16 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-4 w-24 rounded-lg" />
        </div>
      </div>
    </SkeletonCard>
  );
}

export function CashflowChartSkeleton() {
  const barHeights = [
    [16, 22],
    [12, 28],
    [18, 14],
    [10, 24],
    [20, 18],
    [14, 30],
    [88, 52],
    [14, 26],
    [12, 20],
    [18, 34],
    [10, 22],
    [14, 28],
    [16, 24],
    [12, 20],
  ];

  return (
    <SkeletonCard className="p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-20 rounded-lg" />
          <Skeleton className="h-3 w-24 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-3.5 w-20 rounded-md" />
      </div>

      {/* Bar chart area placeholder matching height=168 */}
      <div className="relative flex h-[168px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-white/[0.02] px-2 pt-3 pb-1.5">
        <div className="flex flex-1 items-end justify-between gap-1 border-b border-white/[0.1] pb-0.5">
          {barHeights.map(([incH, expH], idx) => (
            <div key={idx} className="flex flex-1 items-end justify-center gap-0.5">
              <Skeleton
                className="w-1.5 sm:w-2 rounded-t-full bg-primary/25"
                style={{ height: `${incH}%` }}
              />
              <Skeleton
                className="w-1.5 sm:w-2 rounded-t-full bg-rose-500/20"
                style={{ height: `${expH}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <Skeleton className="h-2.5 w-10 rounded-sm bg-white/[0.05]" />
          <Skeleton className="h-2.5 w-10 rounded-sm bg-white/[0.05]" />
          <Skeleton className="h-2.5 w-10 rounded-sm bg-white/[0.05]" />
        </div>
      </div>

      <div className="mt-2 flex items-center gap-4 px-1">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-primary/40" />
          <Skeleton className="h-3 w-16 rounded-md bg-white/[0.05]" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-rose-500/40" />
          <Skeleton className="h-3 w-20 rounded-md bg-white/[0.05]" />
        </div>
        <Skeleton className="ml-auto h-3 w-16 rounded-md bg-white/[0.04]" />
      </div>
    </SkeletonCard>
  );
}

export function RecentTransactionsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <section aria-hidden="true" className="pb-4 sm:pb-0">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <Skeleton className="h-5 w-36 rounded-lg" />
        <Skeleton className="h-4 w-20 rounded-md" />
      </div>
      <div className="space-y-0.5">
        {Array.from({ length: rows }).map((_, idx) => (
          <TransactionRowSkeleton key={idx} />
        ))}
      </div>
    </section>
  );
}

export function CashflowStatsSkeleton() {
  return (
    <SkeletonCard className="p-4 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-36 rounded-lg" />
          <Skeleton className="h-3 w-40 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-4 w-20 rounded-md" />
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <Skeleton className="h-3.5 w-36 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-4 w-20 rounded-lg" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 space-y-1.5">
            <Skeleton className="h-3 w-20 rounded-md bg-white/[0.05]" />
            <Skeleton className="h-4 w-24 rounded-lg" />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 space-y-1.5">
            <Skeleton className="h-3 w-20 rounded-md bg-white/[0.05]" />
            <Skeleton className="h-4 w-24 rounded-lg" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
          <Skeleton className="h-3 w-24 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-3.5 w-24 rounded-md" />
        </div>
      </div>
    </SkeletonCard>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-2">
          <BalanceCardSkeleton />
          <QuickActionsSkeleton />
          <div className="lg:hidden">
            <CycleOverviewSkeleton />
          </div>
          <CashflowChartSkeleton />
          <div className="lg:hidden">
            <CashflowStatsSkeleton />
          </div>
        </div>

        <aside className="hidden min-w-0 space-y-5 lg:block">
          <CycleOverviewSkeleton />
          <CashflowStatsSkeleton />
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// 3. TRANSACTIONS PAGE SKELETONS
// ============================================================================

export function TransactionsSummarySkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-2.5 sm:gap-3">
      <div className="flex items-center gap-2 sm:gap-3 rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/15 via-emerald-950/30 to-[#0c140d] p-3 sm:p-4 backdrop-blur-xl">
        <Skeleton className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-2xl bg-primary/20" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-2.5 w-16 rounded-md" />
          <Skeleton className="h-4 sm:h-5 w-24 sm:w-32 rounded-lg" />
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 rounded-3xl border border-rose-500/20 bg-gradient-to-br from-rose-950/35 via-rose-950/20 to-[#140c0d] p-3 sm:p-4 backdrop-blur-xl">
        <Skeleton className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-2xl bg-rose-500/20" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-2.5 w-16 rounded-md" />
          <Skeleton className="h-4 sm:h-5 w-24 sm:w-32 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function TransactionsPageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6"
    >
      {/* Header + subtitle */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-32 rounded-xl" />
        <Skeleton className="h-4 w-44 rounded-md bg-white/[0.04]" />
      </div>

      {/* Search bar + 4-pill range + dropdown filter row */}
      <div className="space-y-2.5 sm:space-y-3">
        <Skeleton className="h-10 w-full rounded-full" />
        <div className="grid grid-cols-4 sm:inline-flex w-full sm:w-auto gap-1 rounded-full border border-white/15 bg-white/[0.05] p-1">
          <Skeleton className="h-7 w-full sm:w-20 rounded-full" />
          <Skeleton className="h-7 w-full sm:w-24 rounded-full bg-white/[0.04]" />
          <Skeleton className="h-7 w-full sm:w-24 rounded-full bg-white/[0.04]" />
          <Skeleton className="h-7 w-full sm:w-20 rounded-full bg-white/[0.04]" />
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-hidden">
          <Skeleton className="h-8 sm:h-9 w-28 rounded-full" />
          <Skeleton className="h-8 sm:h-9 w-32 rounded-full" />
          <Skeleton className="h-8 sm:h-9 w-32 rounded-full" />
        </div>
      </div>

      {/* 2 SummaryStat cards */}
      <TransactionsSummarySkeleton />

      {/* 2 Date groups with 3 transaction rows each */}
      <TransactionGroupListSkeleton groups={2} rowsPerGroup={3} />
    </div>
  );
}

// ============================================================================
// 4. ACCOUNTS PAGE SKELETON
// ============================================================================

export function AccountsPageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6"
    >
      {/* Header + Add button */}
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-28 rounded-xl" />
          <Skeleton className="h-4 w-28 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-9 w-24 rounded-full bg-primary/20" />
      </div>

      {/* Hero Total Saldo card */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/15 via-emerald-950/30 to-[#0c140d] p-5 sm:p-6 backdrop-blur-xl">
        <Skeleton className="h-3.5 w-24 rounded-md bg-white/[0.12]" />
        <Skeleton className="mt-2.5 h-9 sm:h-10 w-48 sm:w-64 rounded-xl bg-white/[0.15]" />
      </div>

      {/* Wallet cards grid */}
      <div className="space-y-3">
        <Skeleton className="mx-1 h-3.5 w-32 rounded-md bg-white/[0.05]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} className="p-3.5 sm:p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-2xl" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-24 rounded-lg" />
                  <Skeleton className="h-3 w-32 rounded-md bg-white/[0.04]" />
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Skeleton className="h-4 w-20 rounded-lg" />
                  <Skeleton className="h-4 w-4 rounded-md bg-white/[0.04]" />
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.08] pt-2">
                <Skeleton className="h-3 w-28 rounded-md bg-white/[0.04]" />
                <Skeleton className="h-5 w-16 rounded-full bg-white/[0.05]" />
              </div>
            </SkeletonCard>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. BUDGETS PAGE SKELETON
// ============================================================================

export function BudgetRowSkeleton() {
  return (
    <SkeletonCard className="p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-2xl" />
          <Skeleton className="h-4 w-28 sm:w-36 rounded-lg" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Skeleton className="h-6 w-14 rounded-full" />
          <Skeleton className="h-7 w-7 rounded-full bg-white/[0.05]" />
          <Skeleton className="h-7 w-7 rounded-full bg-white/[0.05]" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <Skeleton className="h-4 w-36 rounded-lg" />
          <Skeleton className="h-3.5 w-20 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-28 rounded-md bg-white/[0.05]" />
        <Skeleton className="h-3.5 w-24 rounded-md bg-white/[0.05]" />
      </div>
    </SkeletonCard>
  );
}

export function BudgetsPageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6 pb-5 sm:pb-0"
    >
      {/* Header + Add button */}
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-32 rounded-xl" />
          <Skeleton className="h-4 w-40 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-9 w-24 rounded-full bg-primary/20" />
      </div>

      {/* Hero Anggaran Keseluruhan summary card */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/15 via-emerald-950/30 to-[#0c140d] p-5 sm:p-6 backdrop-blur-xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3.5 w-36 rounded-md bg-white/[0.12]" />
          <Skeleton className="h-5 w-24 rounded-full bg-primary/20" />
        </div>
        <Skeleton className="h-8 w-52 rounded-xl bg-white/[0.15]" />
        <Skeleton className="h-2.5 w-full rounded-full bg-white/[0.12]" />
        <div className="grid grid-cols-2 gap-2.5">
          <Skeleton className="h-12 w-full rounded-2xl bg-black/25" />
          <Skeleton className="h-12 w-full rounded-2xl bg-black/25" />
        </div>
      </div>

      {/* Budget cards list */}
      <div className="space-y-3.5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <BudgetRowSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 6. SETTINGS PAGE SKELETONS (Profile Tab & Categories Tab)
// ============================================================================

export function ProfileFormSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      {/* 2-col Email & Full Name fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-24 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-28 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
      </div>

      {/* Cycle reset day section */}
      <div className="border-t border-white/10 pt-5 space-y-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-4 w-56 rounded-lg" />
            <Skeleton className="h-3 w-full max-w-md rounded-md bg-white/[0.04]" />
          </div>
          <div className="w-full shrink-0 sm:w-52">
            <Skeleton className="h-11 w-full rounded-2xl" />
          </div>
        </div>

        {/* Active period preview pill */}
        <Skeleton className="h-10 w-full rounded-2xl bg-primary/[0.08]" />
      </div>

      {/* Save profile button */}
      <div className="flex justify-end border-t border-white/10 pt-4">
        <Skeleton className="h-10 w-full sm:w-36 rounded-full bg-primary/20" />
      </div>
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <SkeletonCard className="flex items-center gap-3 p-3.5 sm:p-4">
      <Skeleton className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-4 w-28 rounded-lg" />
        <Skeleton className="h-4 w-36 rounded-full bg-white/[0.04]" />
      </div>
    </SkeletonCard>
  );
}

export function CategoriesTabSkeleton() {
  return (
    <div aria-hidden="true" className="w-full space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-40 rounded-lg" />
          <Skeleton className="h-3.5 w-60 rounded-md bg-white/[0.04]" />
        </div>
        <Skeleton className="h-9 w-24 rounded-full bg-primary/20" />
      </div>

      <div className="space-y-6">
        {/* Pengeluaran group */}
        <div className="space-y-3">
          <Skeleton className="mx-1 h-3.5 w-32 rounded-md bg-white/[0.05]" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <CategoryCardSkeleton key={idx} />
            ))}
          </div>
        </div>

        {/* Pemasukan group */}
        <div className="space-y-3">
          <Skeleton className="mx-1 h-3.5 w-28 rounded-md bg-white/[0.05]" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, idx) => (
              <CategoryCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6"
    >
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-36 rounded-xl" />
        <Skeleton className="h-4 w-72 rounded-md bg-white/[0.04]" />
      </div>

      <div className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto gap-1 rounded-full border border-white/15 bg-white/[0.05] p-1">
        <Skeleton className="h-8 w-full sm:w-28 rounded-full" />
        <Skeleton className="h-8 w-full sm:w-28 rounded-full bg-white/[0.04]" />
      </div>

      <SkeletonCard className="p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="h-11 w-11 shrink-0 rounded-2xl bg-primary/15" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28 rounded-lg" />
            <Skeleton className="h-3 w-44 rounded-md bg-white/[0.04]" />
          </div>
        </div>
        <ProfileFormSkeleton />
      </SkeletonCard>
    </div>
  );
}

// ============================================================================
// 7. NAVBAR NOTIFICATION BELL & TRANSACTION MODAL SKELETONS
// ============================================================================

export function NotificationListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-2.5 py-1">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex w-full items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5"
        >
          <Skeleton className="h-8 w-8 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3.5 w-36 rounded-md" />
              <Skeleton className="h-2 w-2 rounded-full" />
            </div>
            <Skeleton className="h-3 w-full rounded-md bg-white/[0.04]" />
            <Skeleton className="h-2.5 w-16 rounded-md bg-white/[0.03]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TransactionFormSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-3.5 sm:space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-full border border-white/15 bg-white/[0.04] p-1">
        <Skeleton className="h-8 rounded-full" />
        <Skeleton className="h-8 rounded-full bg-white/[0.04]" />
        <Skeleton className="h-8 rounded-full bg-white/[0.04]" />
      </div>

      <div className="flex flex-col items-center space-y-2 py-2">
        <Skeleton className="h-3 w-16 rounded-md bg-white/[0.05]" />
        <Skeleton className="h-11 w-48 rounded-2xl" />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-16 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-24 rounded-md bg-white/[0.05]" />
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Skeleton className="h-3 w-28 rounded-md bg-white/[0.05]" />
        <Skeleton className="h-11 w-full rounded-2xl" />
      </div>

      <Skeleton className={cn("h-11 w-full rounded-full bg-primary/20")} />
    </div>
  );
}

// ============================================================================
// 8. ROUTE-AWARE SUSPENSE FALLBACK FOR DASHBOARD LAYOUT
// ============================================================================

export function RouteSuspenseSkeleton({ pathname }: { pathname: string }) {
  if (pathname.startsWith("/transactions")) {
    return <TransactionsPageSkeleton />;
  }
  if (pathname.startsWith("/accounts")) {
    return <AccountsPageSkeleton />;
  }
  if (pathname.startsWith("/budgets")) {
    return <BudgetsPageSkeleton />;
  }
  if (pathname.startsWith("/settings")) {
    return <SettingsPageSkeleton />;
  }
  return <DashboardSkeleton />;
}
