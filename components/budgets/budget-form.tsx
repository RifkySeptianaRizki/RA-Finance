"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { Category } from "@/types/database";
import type { BudgetWithSpend } from "@/lib/data";
import {
  createBudget,
  updateBudget,
  deleteBudget,
} from "@/app/(dashboard)/budgets/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Icon } from "@/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Add/edit a category budget. On add, only expense categories without an
 * existing budget are selectable. On edit, the category is fixed and only the
 * monthly limit changes.
 */
export function BudgetForm({
  initial,
  availableCategories,
  onSuccess,
}: {
  initial?: BudgetWithSpend | null;
  /** Expense categories that don't yet have a budget (add mode only). */
  availableCategories: Category[];
  onSuccess?: () => void;
}) {
  const editing = Boolean(initial);
  const [categoryId, setCategoryId] = React.useState(
    initial?.category_id ?? availableCategories[0]?.id ?? "",
  );
  const [limit, setLimit] = React.useState<number>(initial?.limit_amount ?? 0);
  const [pending, startTransition] = React.useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = editing
        ? await updateBudget(initial!.id, limit)
        : await createBudget({ category_id: categoryId, limit_amount: limit });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(editing ? "Anggaran diperbarui" : "Anggaran ditambahkan");
      onSuccess?.();
    });
  }

  function onDelete() {
    if (!initial) return;
    startTransition(async () => {
      const res = await deleteBudget(initial.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Anggaran dihapus");
      onSuccess?.();
    });
  }

  if (!editing && availableCategories.length === 0) {
    return (
      <p className="rounded-2xl bg-secondary/50 p-4 text-sm text-muted-foreground">
        Semua kategori pengeluaran sudah punya anggaran.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label>Kategori</Label>
        {editing ? (
          <div className="flex items-center gap-2 rounded-2xl bg-secondary/40 px-4 py-3">
            <Icon
              name={initial!.category?.icon_name ?? "circle-dollar-sign"}
              className="h-5 w-5 text-muted-foreground"
            />
            <span className="font-medium">
              {initial!.category?.name ?? "Kategori"}
            </span>
          </div>
        ) : (
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Pilih kategori" />
            </SelectTrigger>
            <SelectContent>
              {availableCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span className="flex items-center gap-2">
                    <Icon name={c.icon_name} className="h-4 w-4" />
                    {c.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="budget-limit">Batas per bulan</Label>
        <CurrencyInput
          id="budget-limit"
          big
          autoFocus
          value={limit}
          onValueChange={setLimit}
        />
      </div>

      <div className="flex gap-3 pt-1">
        {editing && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onDelete}
            disabled={pending}
            className="text-destructive hover:bg-destructive/10"
            aria-label="Hapus anggaran"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {editing ? "Simpan perubahan" : "Simpan anggaran"}
        </Button>
      </div>
    </form>
  );
}
