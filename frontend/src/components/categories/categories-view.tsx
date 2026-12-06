import * as React from "react";
import { Plus, Tags } from "lucide-react";
import type { Category } from "@/types/database";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { CategoryForm } from "./category-form";

export function CategoriesView({ categories }: { categories: Category[] }) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);

  function openAdd() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(c: Category) {
    setEditing(c);
    setOpen(true);
  }

  const expenses = categories.filter((c) => c.type === "expense");
  const incomes = categories.filter((c) => c.type === "income");

  return (
    <div className="w-full space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight">
            Kategori Transaksi
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Kelola kategori pengeluaran dan pemasukan Anda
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

      {categories.length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-white/[0.02] flex flex-col items-center gap-3 px-6 py-12 text-center backdrop-blur-xl shadow-xl">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/15 text-primary">
            <Tags className="h-7 w-7" />
          </span>
          <div>
            <p className="font-bold text-white text-base sm:text-lg">
              Belum ada kategori
            </p>
            <p className="mt-1 text-xs sm:text-sm text-white/60">
              Buat kategori untuk mengelompokkan transaksi Anda.
            </p>
          </div>
          <button
            onClick={openAdd}
            className="mt-2 flex items-center gap-1.5 rounded-full border border-white/30 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(194,241,60,0.35)] transition-all hover:scale-105"
          >
            <Plus className="h-4 w-4" strokeWidth={2.8} />
            Buat kategori
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {expenses.length > 0 && (
            <div className="space-y-3">
              <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Pengeluaran ({expenses.length})
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {expenses.map((c) => (
                  <CategoryCard
                    key={c.id}
                    category={c}
                    onClick={() => openEdit(c)}
                  />
                ))}
              </div>
            </div>
          )}

          {incomes.length > 0 && (
            <div className="space-y-3">
              <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Pemasukan ({incomes.length})
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {incomes.map((c) => (
                  <CategoryCard
                    key={c.id}
                    category={c}
                    onClick={() => openEdit(c)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Ubah kategori" : "Tambah kategori"}
        description={
          editing
            ? "Ubah nama atau ikon kategori ini."
            : "Buat kategori baru untuk transaksi Anda."
        }
      >
        <CategoryForm
          key={editing?.id ?? "new"}
          initial={editing}
          onSuccess={() => setOpen(false)}
        />
      </ResponsiveModal>
    </div>
  );
}

function CategoryCard({
  category,
  onClick,
}: {
  category: Category;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-white/[0.02] p-3.5 sm:p-4 text-left backdrop-blur-xl shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.14)] transition-all duration-200 hover:border-primary/50 hover:from-white/[0.12] active:scale-[0.98]"
    >
      <span
        className={cn(
          "flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border transition-transform group-hover:scale-105",
          category.type === "expense"
            ? "border-rose-500/25 bg-rose-500/15 text-rose-400"
            : "border-primary/25 bg-primary/15 text-primary",
        )}
      >
        <Icon
          name={category.icon_name?.trim() || "circle-dollar-sign"}
          className="h-5 w-5"
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm sm:text-[15px] font-semibold text-foreground group-hover:text-primary transition-colors">
          {category.name}
        </p>
        {category.type === "expense" ? (
          <span
            className={cn(
              "mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-medium",
              category.expense_nature === "fixed_bill"
                ? "border-sky-400/30 bg-sky-500/10 text-sky-300"
                : "border-white/10 bg-white/[0.04] text-muted-foreground",
            )}
          >
            {category.expense_nature === "fixed_bill"
              ? "Pengeluaran • Kewajiban Tetap"
              : "Pengeluaran • Batas Jatah"}
          </span>
        ) : (
          <p className="mt-0.5 text-xs text-muted-foreground">Pemasukan</p>
        )}
      </div>
    </button>
  );
}
