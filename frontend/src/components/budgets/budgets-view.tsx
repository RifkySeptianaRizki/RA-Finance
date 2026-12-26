import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, Pencil, Plus, Target } from "lucide-react";
import type {
  BudgetWithSpend,
  Category,
  ExpenseNature,
} from "@/types/database";
import {
  computeCycleProgress,
  formatPeriodRange,
} from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { Progress } from "@/components/ui/progress";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { BudgetForm } from "./budget-form";
import { BudgetDetailModal } from "./budget-detail-modal";

export function BudgetsView({
  budgets,
  availableCategories,
  cycleStartDay = 1,
  periodStart,
  periodEnd,
}: {
  budgets: BudgetWithSpend[];
  availableCategories: Category[];
  cycleStartDay?: number;
  periodStart?: string;
  periodEnd?: string;
}) {
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BudgetWithSpend | null>(null);
  const [detailBudget, setDetailBudget] =
    React.useState<BudgetWithSpend | null>(null);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(b: BudgetWithSpend) {
    setEditing(b);
    setFormOpen(true);
  }
  function openDetail(b: BudgetWithSpend) {
    setDetailBudget(b);
  }

  const totalLimit = budgets.reduce((s, b) => s + b.limit_amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalRemaining = Math.max(0, totalLimit - totalSpent);
  const totalPct = totalLimit > 0 ? totalSpent / totalLimit : 0;
  const { totalDays } = computeCycleProgress(periodStart, periodEnd);
  const dailyTotalAllowance = totalDays > 0 ? totalLimit / totalDays : 0;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6 pb-5 sm:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Anggaran</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            {formatPeriodRange(periodStart, periodEnd, cycleStartDay)}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(209,254,23,0.35),inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all hover:scale-105 active:scale-95"
        >
          <Plus className="h-4 w-4" strokeWidth={2.8} />
          Tambah
        </button>
      </div>

      {budgets.length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-[#141614]/85 bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-transparent flex flex-col items-center gap-3 px-6 py-12 text-center backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.14)]">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/20 text-primary">
            <Target className="h-7 w-7" />
          </span>
          <div>
            <p className="font-bold text-white text-base sm:text-lg">
              Belum ada anggaran
            </p>
            <p className="mt-1 text-xs sm:text-sm text-white/60">
              Tetapkan batas pengeluaran per kategori untuk mengontrol
              pengeluaran bulanan.
            </p>
          </div>
          <button
            onClick={openAdd}
            className="mt-2 flex items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(209,254,23,0.35)] transition-all hover:scale-105"
          >
            <Plus className="h-4 w-4" strokeWidth={2.8} />
            Buat anggaran
          </button>
        </div>
      ) : (
        <>
          {/* Organic Liquid Cutout Hero Card for Overall Budget Summary */}
          <div className="relative">
            {/* Distinct top organic cutout silhouette (mirrored rhythm from Dompet card) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 62"
              preserveAspectRatio="none"
              className="block h-[50px] sm:h-[58px] w-full"
            >
              {/* Floating pill at top-left */}
              <rect x="12" y="6" width="84" height="22" rx="11" fill="#D1FE17" />

              {/* Organic stepped wave merging seamlessly into card body */}
              <path
                d="M 0 62 L 0 56 Q 0 42 18 42 L 88 42 Q 102 42 102 33 Q 102 24 116 24 L 154 24 Q 168 24 168 14 Q 168 4 184 4 L 216 4 Q 232 4 232 18 L 232 30 Q 232 44 248 44 L 274 44 Q 288 44 288 33 Q 288 22 302 22 L 322 22 Q 336 22 336 12 Q 336 2 350 2 L 378 2 Q 390 2 390 11 Q 390 20 376 20 L 354 20 Q 340 20 340 29 Q 340 38 354 38 L 386 38 Q 400 38 400 50 L 400 62 Z"
                fill="#D1FE17"
              />
            </svg>

            {/* Solid #D1FE17 card body with crisp dark typography */}
            <div className="-mt-px rounded-b-[26px] bg-[#D1FE17] px-5 pb-5 pt-0 sm:px-6 sm:pb-6 sm:pt-0 text-[#090909]">
              <div className="space-y-3.5">
                <div className="-mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-black/60">
                    Anggaran Keseluruhan
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums",
                      totalPct >= 0.9
                        ? "bg-rose-600 text-white"
                        : "bg-[#090909] text-[#D1FE17]",
                    )}
                  >
                    {Math.round(totalPct * 100)}% terpakai
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#090909] tabular-nums">
                    <AnimatedCurrency value={totalSpent} />
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-black/60 tabular-nums">
                    dari <AnimatedCurrency value={totalLimit} />
                  </span>
                </div>

                <Progress
                  value={Math.min(100, totalPct * 100)}
                  className="h-2.5 bg-black/15"
                  indicatorClassName={
                    totalPct >= 0.9 ? "bg-rose-600" : "bg-[#090909]"
                  }
                />

                <div className="grid grid-cols-2 divide-x divide-black/10 rounded-2xl border border-black/10 bg-black/[0.06]">
                  <div className="min-w-0 px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold text-black/60">
                      Sisa Keseluruhan
                    </p>
                    <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold text-[#090909] tabular-nums">
                      <AnimatedCurrency value={totalRemaining} />
                    </p>
                  </div>
                  <div className="min-w-0 px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold text-black/60">
                      Jatah Harian Total
                    </p>
                    <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold text-[#090909] tabular-nums">
                      <AnimatedCurrency value={dailyTotalAllowance} suffix="/hari" />
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            {budgets.map((b) => (
              <BudgetRow
                key={b.id}
                budget={b}
                totalDays={totalDays}
                onViewDetail={() => openDetail(b)}
                onEdit={() => openEdit(b)}
              />
            ))}
          </div>
        </>
      )}

      <BudgetDetailModal
        budget={detailBudget}
        open={Boolean(detailBudget)}
        onOpenChange={(open) => {
          if (!open) setDetailBudget(null);
        }}
        onEdit={(b) => openEdit(b)}
        cycleStartDay={cycleStartDay}
        periodStart={periodStart}
        periodEnd={periodEnd}
      />

      <ResponsiveModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Ubah anggaran" : "Tambah anggaran"}
        description={
          cycleStartDay > 1
            ? `Batas pengeluaran dihitung ulang setiap tanggal ${cycleStartDay}.`
            : "Batas pengeluaran dihitung ulang setiap awal bulan."
        }
      >
        <BudgetForm
          key={editing?.id ?? "new"}
          initial={editing}
          availableCategories={availableCategories}
          onSuccess={() => setFormOpen(false)}
        />
      </ResponsiveModal>
    </div>
  );
}

function BudgetRow({
  budget,
  totalDays,
  onViewDetail,
  onEdit,
}: {
  budget: BudgetWithSpend;
  totalDays: number;
  onViewDetail: () => void;
  onEdit: () => void;
}) {
  const nature: ExpenseNature =
    budget.expense_nature ??
    budget.category?.expense_nature ??
    "spending_limit";
  const isFixedBill = nature === "fixed_bill";
  const limit = budget.limit_amount;
  const spent = budget.spent;
  const pct = limit > 0 ? spent / limit : 0;
  const remaining = limit - spent;
  const dailyAllowance = totalDays > 0 ? limit / totalDays : 0;

  const over = !isFixedBill && spent > limit;
  const near = !isFixedBill && !over && pct >= 0.8;

  const billPaid = isFixedBill && spent >= limit;
  const billPartial = isFixedBill && spent > 0 && spent < limit;
  const billUnpaid = isFixedBill && spent <= 0;

  const iconTone = isFixedBill
    ? billPaid
      ? "border-primary/30 bg-primary/15 text-primary"
      : billPartial
        ? "border-sky-400/35 bg-sky-500/15 text-sky-300"
        : "border-white/15 bg-white/[0.06] text-white/65"
    : over
      ? "border-rose-500/35 bg-rose-500/15 text-rose-400"
      : near
        ? "border-amber-400/35 bg-amber-400/15 text-amber-300"
        : "border-primary/25 bg-primary/15 text-primary";

  const badgeTone = isFixedBill
    ? billPaid
      ? "border-primary/35 bg-primary/15 text-primary"
      : billPartial
        ? "border-sky-400/35 bg-sky-500/15 text-sky-300"
        : "border-white/15 bg-white/[0.06] text-white/65"
    : over
      ? "border-rose-500/35 bg-rose-500/15 text-rose-400"
      : near
        ? "border-amber-400/35 bg-amber-400/15 text-amber-300"
        : "border-primary/35 bg-primary/15 text-primary";

  const badgeLabel = isFixedBill
    ? billPaid
      ? "Lunas · 100%"
      : billUnpaid
        ? "Belum bayar"
        : `${Math.round(pct * 100)}%`
    : `${Math.round(pct * 100)}%`;

  const barValue = isFixedBill
    ? billUnpaid
      ? 0
      : Math.min(100, pct * 100)
    : Math.min(100, pct * 100);

  const barIndicatorClass = isFixedBill
    ? billPaid
      ? "bg-primary/85"
      : billPartial
        ? "bg-sky-400/80"
        : "bg-white/20"
    : over
      ? "bg-rose-500/85"
      : near
        ? "bg-amber-400/80"
        : "bg-primary/85";

  const statusTone = isFixedBill
    ? billPaid
      ? "text-primary"
      : billPartial
        ? "text-sky-300"
        : "text-white/60"
    : over
      ? "text-rose-400"
      : near
        ? "text-amber-300"
        : "text-white/80";

  return (
    <div className="group relative overflow-hidden w-full rounded-3xl border border-white/[0.12] bg-[#141614]/85 bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent p-4 sm:p-5 backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.12)] transition-all duration-200 hover:border-primary/45 hover:bg-[#191c19]/90 space-y-3">
      {/* Row 1: Icon + Category Name (Clean!) | Status Pill + Eye + Pencil */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border shadow-sm transition-transform group-hover:scale-105",
              iconTone,
            )}
          >
            <Icon
              name={budget.category?.icon_name?.trim() || "circle-dollar-sign"}
              className="h-5 w-5 shrink-0"
            />
          </span>
          <p className="truncate font-bold text-white text-sm sm:text-[15px]">
            {budget.category?.name ?? "Kategori"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums border leading-none",
              badgeTone,
            )}
          >
            {badgeLabel}
          </span>

          <button
            type="button"
            onClick={onViewDetail}
            title="Lihat detail & pembagian per hari"
            aria-label={`Lihat detail anggaran ${budget.category?.name ?? ""}`}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 transition-colors hover:border-primary/40 hover:bg-primary/15 hover:text-primary active:scale-95"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onEdit}
            title="Ubah batas anggaran"
            aria-label={`Ubah anggaran ${budget.category?.name ?? ""}`}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 transition-colors hover:border-primary/40 hover:bg-primary/15 hover:text-primary active:scale-95"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Dedicated Full-Width Amounts + Progress Bar (Never Truncated) */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm sm:text-[15px] tabular-nums">
            <span className="font-bold text-white">
              <AnimatedCurrency value={spent} />
            </span>{" "}
            <span className="text-xs text-white/45">
              / <AnimatedCurrency value={limit} />
            </span>
          </p>
          {isFixedBill ? (
            <span className="shrink-0 rounded-full border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-300 leading-none">
              Kewajiban Tetap
            </span>
          ) : (
            <span className="shrink-0 text-[11px] font-medium text-white/50 tabular-nums">
              ~<AnimatedCurrency value={dailyAllowance} suffix="/hr" />
            </span>
          )}
        </div>

        <Progress
          value={barValue}
          className="h-2 bg-white/[0.08]"
          indicatorClassName={barIndicatorClass}
        />
      </div>

      {/* Row 3: Clean Status & Transactions Link */}
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className={cn("truncate", statusTone)}>
          {isFixedBill ? (
            billPaid ? (
              "Kewajiban terpenuhi"
            ) : billPartial ? (
              <AnimatedCurrency value={limit - spent} prefix="Kurang " />
            ) : (
              "Belum dibayar"
            )
          ) : over ? (
            <AnimatedCurrency value={spent - limit} prefix="Melebihi " />
          ) : (
            <AnimatedCurrency value={remaining} prefix="Sisa " />
          )}
        </span>

        <Link
          to={`/transactions?category=${budget.category_id}`}
          className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-white/65 transition-colors hover:text-primary"
        >
          Lihat transaksi
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
