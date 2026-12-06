import * as React from "react";
import { Plus, Target } from "lucide-react";
import type { BudgetWithSpend, Category } from "@/types/database";
import { formatIDR, formatPeriodRange } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { Progress } from "@/components/ui/progress";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { BudgetForm } from "./budget-form";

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
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BudgetWithSpend | null>(null);

  function openAdd() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(b: BudgetWithSpend) {
    setEditing(b);
    setOpen(true);
  }

  const totalLimit = budgets.reduce((s, b) => s + b.limit_amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalPct = totalLimit > 0 ? totalSpent / totalLimit : 0;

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
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(194,241,60,0.35),inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all hover:scale-105 active:scale-95"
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
            className="mt-2 flex items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(194,241,60,0.35)] transition-all hover:scale-105"
          >
            <Plus className="h-4 w-4" strokeWidth={2.8} />
            Buat anggaran
          </button>
        </div>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-[#141614]/85 bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-transparent p-4 sm:p-5 backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.14)]">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-white/60">
                Total terpakai
              </span>
              <span className="text-sm font-extrabold text-white tabular-nums">
                {formatIDR(totalSpent)}{" "}
                <span className="font-normal text-white/50">
                  / {formatIDR(totalLimit)}
                </span>
              </span>
            </div>
            <Progress
              value={Math.min(100, totalPct * 100)}
              indicatorClassName={totalPct >= 0.9 ? "bg-rose-500" : "bg-primary"}
            />
          </div>

          <div className="space-y-3">
            {budgets.map((b) => (
              <BudgetRow key={b.id} budget={b} onClick={() => openEdit(b)} />
            ))}
          </div>
        </>
      )}

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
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
          onSuccess={() => setOpen(false)}
        />
      </ResponsiveModal>
    </div>
  );
}

function BudgetRow({
  budget,
  onClick,
}: {
  budget: BudgetWithSpend;
  onClick: () => void;
}) {
  const pct = budget.limit_amount > 0 ? budget.spent / budget.limit_amount : 0;
  const near = pct >= 0.9;
  const over = budget.spent > budget.limit_amount;
  const remaining = budget.limit_amount - budget.spent;

  return (
    <button
      onClick={onClick}
      className="group relative overflow-hidden w-full rounded-3xl border border-white/[0.12] bg-[#141614]/85 bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-transparent p-4 sm:p-5 backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.14)] text-left transition-all duration-200 hover:border-primary/45 hover:bg-[#191c19]/90 active:scale-[0.98]"
    >
      <div className="mb-2.5 flex items-center gap-3">
        <span
          className={cn(
            "flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border shadow-sm transition-transform group-hover:scale-105",
            over
              ? "border-rose-500/35 bg-rose-500/15 text-rose-400"
              : near
                ? "border-amber-400/35 bg-amber-400/15 text-amber-300"
                : "border-primary/25 bg-primary/15 text-primary",
          )}
        >
          <Icon
            name={budget.category?.icon_name?.trim() || "circle-dollar-sign"}
            className="h-5 w-5 shrink-0"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-white text-sm sm:text-[15px] group-hover:text-primary transition-colors">
            {budget.category?.name ?? "Kategori"}
          </p>
          <p className="mt-0.5 truncate text-xs text-white/70 tabular-nums">
            {formatIDR(budget.spent)}{" "}
            <span className="text-white/40">
              / {formatIDR(budget.limit_amount)}
            </span>
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums border",
            over
              ? "border-rose-500/35 bg-rose-500/15 text-rose-400"
              : near
                ? "border-amber-400/35 bg-amber-400/15 text-amber-300"
                : "border-primary/35 bg-primary/15 text-primary",
          )}
        >
          {Math.round(pct * 100)}%
        </span>
      </div>

      <Progress
        value={Math.min(100, pct * 100)}
        indicatorClassName={
          over ? "bg-rose-500" : near ? "bg-amber-400" : "bg-primary"
        }
      />

      <div className="mt-2.5 flex items-center justify-between text-xs font-semibold">
        <span className={over ? "text-rose-400" : "text-white/80"}>
          {over
            ? `Melebihi ${formatIDR(Math.abs(remaining))}`
            : `Sisa ${formatIDR(remaining)}`}
        </span>
      </div>
    </button>
  );
}
